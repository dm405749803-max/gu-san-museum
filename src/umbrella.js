import * as THREE from "three";

const textureLoader = new THREE.TextureLoader();
const canopyTextureCache = new Map();

const bambooRibTexture = textureLoader.load(
  new URL("../assets/textures/bamboo-rib.png", import.meta.url).href,
);
bambooRibTexture.colorSpace = THREE.SRGBColorSpace;
bambooRibTexture.wrapS = THREE.RepeatWrapping;
bambooRibTexture.wrapT = THREE.RepeatWrapping;
bambooRibTexture.repeat.set(1, 3);

const woodHandleTexture = textureLoader.load(
  new URL("../assets/textures/wood-handle.png", import.meta.url).href,
);
woodHandleTexture.colorSpace = THREE.SRGBColorSpace;
woodHandleTexture.wrapS = THREE.RepeatWrapping;
woodHandleTexture.wrapT = THREE.RepeatWrapping;
woodHandleTexture.center.set(0.5, 0.5);
woodHandleTexture.rotation = Math.PI / 2;
woodHandleTexture.repeat.set(1, 2);

/**
 * 按参数创建一把油纸伞。
 *
 * openAmount 从 0 到 1 变化时，下巢、撑骨、伞骨和伞面会一起运动。
 */
export function createUmbrella(params = {}) {
  const ribCount = Math.max(6, Math.floor(params.ribCount ?? 24));
  const openAmount = THREE.MathUtils.clamp(params.openAmount ?? 1, 0, 1);

  const canopyRadius = Math.max(0.1, params.canopyRadius ?? 2.2);
  const canopyDrop = Math.max(0.05, params.canopyDrop ?? 0.72);
  const canopyRise = Math.max(0, params.canopyRise ?? 0.1);
  const radialSegments = Math.max(2, Math.floor(params.radialSegments ?? 24));
  const panelSegments = Math.max(4, Math.floor(params.panelSegments ?? 16));

  const shaftLength = params.shaftLength ?? 4;
  const shaftRadius = params.shaftRadius ?? 0.035;
  const ribRadius = params.ribRadius ?? 0.018;
  const stretcherRadius = params.stretcherRadius ?? 0.014;
  const canopyClearance = Math.max(
    ribRadius,
    params.canopyClearance ?? ribRadius * 1.5,
  );
  const stretcherAttach = THREE.MathUtils.clamp(
    params.stretcherAttach ?? 0.5,
    0.1,
    0.9,
  );

  const upperHubRadius = params.upperHubRadius ?? 0.11;
  const upperHubHeight = params.upperHubHeight ?? 0.18;
  const lowerHubRadius = params.lowerHubRadius ?? 0.12;
  const lowerHubHeight = params.lowerHubHeight ?? 0.22;
  const lowerHubOpenOffset = Math.max(
    0.1,
    params.lowerHubOpenOffset ?? 1.15,
  );
  const lowerHubClosedOffset = Math.max(
    lowerHubOpenOffset,
    params.lowerHubClosedOffset ?? 2.5,
  );

  const handleLength = params.handleLength ?? 0.65;
  const handleRadius = params.handleRadius ?? 0.09;

  const canopyColor = params.canopyColor ?? 0xc9a86a;
  const canopyTexturePath =
    typeof params.canopyTexture === "string" && params.canopyTexture.trim()
      ? params.canopyTexture
      : null;
  const transmission = THREE.MathUtils.clamp(params.transmission ?? 0.35, 0, 1);
  const roughness = THREE.MathUtils.clamp(params.roughness ?? 0.48, 0, 1);
  const shaftColor = params.shaftColor ?? 0x493426;
  const ribColor = params.ribColor ?? 0x4b5f36;
  const hubColor = params.hubColor ?? 0x75543a;
  const handleColor = params.handleColor ?? 0xffffff;

  const umbrella = new THREE.Group();
  umbrella.name = "umbrella";

  let canopyTexture = null;
  if (canopyTexturePath) {
    canopyTexture = canopyTextureCache.get(canopyTexturePath) ?? null;
    if (!canopyTexture) {
      canopyTexture = textureLoader.load(canopyTexturePath);
      canopyTexture.colorSpace = THREE.SRGBColorSpace;
      canopyTexture.wrapS = THREE.ClampToEdgeWrapping;
      canopyTexture.wrapT = THREE.ClampToEdgeWrapping;
      canopyTextureCache.set(canopyTexturePath, canopyTexture);
    }
  }

  const canopyMaterial = new THREE.MeshPhysicalMaterial({
    color: canopyTexture ? 0xffffff : canopyColor,
    map: canopyTexture,
    transmission,
    roughness,
    metalness: 0,
    thickness: 0.025,
    ior: 1.35,
    opacity: 1,
    transparent: false,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
  const shaftMaterial = new THREE.MeshStandardMaterial({
    color: shaftColor,
    roughness: 0.72,
    metalness: 0,
  });
  const ribMaterial = new THREE.MeshStandardMaterial({
    color: ribColor,
    map: bambooRibTexture,
    roughness: 0.82,
    metalness: 0,
    envMapIntensity: 0.2,
  });
  const hubMaterial = new THREE.MeshStandardMaterial({
    color: hubColor,
    roughness: 0.72,
    metalness: 0,
  });
  const handleMaterial = new THREE.MeshStandardMaterial({
    color: handleColor,
    map: woodHandleTexture,
    roughness: 0.76,
    metalness: 0,
  });

  const shaftTopY = shaftLength / 2;
  const shaftBottomY = -shaftLength / 2;

  // 完全张开时，伞骨末端正好落在指定的伞面半径和垂度上。
  // 伞骨长度在整个开合过程中保持不变。
  const ribLength = Math.hypot(canopyRadius, canopyDrop);
  const openRibAngle = Math.atan2(canopyRadius, canopyDrop);
  const ribAttachLength = ribLength * stretcherAttach;

  // 撑骨长度由完全张开时的三角形关系确定，之后始终保持不变。
  const stretcherLength = Math.sqrt(
    ribAttachLength ** 2 +
      lowerHubOpenOffset ** 2 -
      2 *
        ribAttachLength *
        lowerHubOpenOffset *
        Math.cos(openRibAngle),
  );

  // 下巢沿中棒上移。根据两根定长杆组成的三角形，反推出伞骨张角。
  // 这样撑骨端点始终接在伞骨中点，不会在运动中伸长或脱开。
  const minimumHubOffset =
    Math.abs(ribAttachLength - stretcherLength) + 0.0001;
  const maximumHubOffset = ribAttachLength + stretcherLength - 0.0001;
  const requestedHubOffset = THREE.MathUtils.lerp(
    lowerHubClosedOffset,
    lowerHubOpenOffset,
    openAmount,
  );
  const currentHubOffset = THREE.MathUtils.clamp(
    requestedHubOffset,
    minimumHubOffset,
    maximumHubOffset,
  );
  const ribAngleCosine = THREE.MathUtils.clamp(
    (ribAttachLength ** 2 +
      currentHubOffset ** 2 -
      stretcherLength ** 2) /
      (2 * ribAttachLength * currentHubOffset),
    -1,
    1,
  );
  const currentRibAngle = Math.acos(ribAngleCosine);
  const currentCanopyRadius = ribLength * Math.sin(currentRibAngle);
  const currentCanopyDrop = ribLength * Math.cos(currentRibAngle);
  const currentCanopyRise =
    canopyRise * (currentCanopyRadius / canopyRadius);

  // 伞骨围绕固定的上巢转动。伞面会沿法线方向盖在伞骨外侧，
  // 给圆杆自身的粗细留出空间，而不是让伞骨穿过伞面。
  const canopyApexY = shaftTopY;
  const canopyEdgeY = canopyApexY - currentCanopyDrop;
  const ribPivotY = canopyApexY;
  const ribEdgeY = canopyEdgeY;
  const lowerHubY = ribPivotY - currentHubOffset;

  // 创建一根连接两个点的细圆杆。
  const makeRod = (start, end, radius, material, name) => {
    const direction = new THREE.Vector3().subVectors(end, start);
    const length = direction.length();
    const geometry = new THREE.CylinderGeometry(radius, radius, length, 8);
    const rod = new THREE.Mesh(geometry, material);

    rod.name = name;
    rod.position.copy(start).add(end).multiplyScalar(0.5);
    rod.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize(),
    );

    return rod;
  };

  // 中棒从伞顶一直贯穿到手柄。
  const shaftGeometry = new THREE.CylinderGeometry(
    shaftRadius,
    shaftRadius,
    shaftLength,
    16,
  );
  const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);
  shaft.name = "shaft";
  umbrella.add(shaft);

  // 上巢固定在中棒顶端。
  const upperHubGeometry = new THREE.CylinderGeometry(
    upperHubRadius * 0.76,
    upperHubRadius,
    upperHubHeight,
    20,
  );
  const upperHub = new THREE.Mesh(upperHubGeometry, hubMaterial);
  upperHub.name = "upper-hub";
  const upperHubCanopyGap = Math.max(0.004, ribRadius * 0.35);
  upperHub.position.y =
    shaftTopY - upperHubHeight / 2 - upperHubCanopyGap;
  umbrella.add(upperHub);

  // 下巢在张开时靠近上巢，在收拢时沿中棒向下移动。
  const lowerHubGeometry = new THREE.CylinderGeometry(
    lowerHubRadius,
    lowerHubRadius * 0.82,
    lowerHubHeight,
    20,
  );
  const lowerHub = new THREE.Mesh(lowerHubGeometry, hubMaterial);
  lowerHub.name = "lower-hub";
  lowerHub.position.y = lowerHubY;
  umbrella.add(lowerHub);

  // 每一根伞骨都从上巢伸到伞面边缘；撑骨连接下巢和伞骨中点。
  const ribs = new THREE.Group();
  ribs.name = "ribs";
  const stretchers = new THREE.Group();
  stretchers.name = "stretchers";
  const ribVisibleStartDistance = Math.min(upperHubRadius, ribLength * 0.25);

  for (let index = 0; index < ribCount; index += 1) {
    const angle = (index / ribCount) * Math.PI * 2;
    const ribPivot = new THREE.Vector3(0, ribPivotY, 0);
    const ribStart = new THREE.Vector3(
      Math.cos(angle) * Math.sin(currentRibAngle) * ribVisibleStartDistance,
      ribPivotY - Math.cos(currentRibAngle) * ribVisibleStartDistance,
      Math.sin(angle) * Math.sin(currentRibAngle) * ribVisibleStartDistance,
    );
    const ribEnd = new THREE.Vector3(
      Math.cos(angle) * currentCanopyRadius,
      ribEdgeY,
      Math.sin(angle) * currentCanopyRadius,
    );
    const rib = makeRod(
      ribStart,
      ribEnd,
      ribRadius,
      ribMaterial,
      `rib-${index + 1}`,
    );
    ribs.add(rib);

    const ribMiddle = new THREE.Vector3().lerpVectors(
      ribPivot,
      ribEnd,
      stretcherAttach,
    );
    const stretcherStart = new THREE.Vector3(0, lowerHubY, 0);
    const stretcher = makeRod(
      stretcherStart,
      ribMiddle,
      stretcherRadius,
      ribMaterial,
      `stretcher-${index + 1}`,
    );
    stretchers.add(stretcher);
  }

  umbrella.add(ribs, stretchers);

  // 伞面按伞骨数量分片。每片在两根伞骨之间向下微微弧垂，
  // 因此不是一个平直的圆锥，同时边缘仍准确落在伞骨末端。
  const canopy = new THREE.Group();
  canopy.name = "canopy";
  const canopyPositions = [];
  const canopyUvs = [];
  const canopyIndices = [];
  const canopyOuterRadius = Math.max(
    0.0001,
    currentCanopyRadius + canopyClearance * Math.cos(currentRibAngle),
  );

  for (let panelIndex = 0; panelIndex < ribCount; panelIndex += 1) {
    const startAngle = (panelIndex / ribCount) * Math.PI * 2;
    const endAngle = ((panelIndex + 1) / ribCount) * Math.PI * 2;
    const positions = [0, canopyApexY, 0];
    const uvs = [0.5, 0.5];
    const indices = [];

    for (let radialStep = 1; radialStep <= radialSegments; radialStep += 1) {
      const radialRatio = radialStep / radialSegments;
      const distanceFromApex = ribLength * radialRatio;
      const hubCoverDistance = Math.max(upperHubRadius, canopyClearance * 2);
      const clearanceRatio = Math.min(
        1,
        distanceFromApex / hubCoverDistance,
      );
      const surfaceClearance = canopyClearance * clearanceRatio;
      const radius =
        currentCanopyRadius * radialRatio +
        surfaceClearance * Math.cos(currentRibAngle);

      for (let panelStep = 0; panelStep <= panelSegments; panelStep += 1) {
        const panelRatio = panelStep / panelSegments;
        const angle = THREE.MathUtils.lerp(startAngle, endAngle, panelRatio);
        const panelCurve = Math.sin(Math.PI * panelRatio);
        const sag =
          currentCanopyRise *
          Math.sin(Math.PI * radialRatio) *
          panelCurve ** 4;
        const y =
          canopyApexY -
          currentCanopyDrop * radialRatio +
          surfaceClearance * Math.sin(currentRibAngle) -
          sag;

        positions.push(
          Math.cos(angle) * radius,
          y,
          Math.sin(angle) * radius,
        );

        // 贴图按俯视时的极坐标展开：伞顶是图片圆心，伞边是图片外圆。
        // 相邻伞片共用同一套计算，因此跨越分片接缝时图案仍然连续。
        const uvRadius = THREE.MathUtils.clamp(
          radius / canopyOuterRadius,
          0,
          1,
        );
        uvs.push(
          0.5 + Math.cos(angle) * uvRadius * 0.5,
          0.5 + Math.sin(angle) * uvRadius * 0.5,
        );
      }
    }

    // 连接伞顶与第一圈顶点。
    for (let panelStep = 0; panelStep < panelSegments; panelStep += 1) {
      const first = 1 + panelStep;
      indices.push(0, first + 1, first);
    }

    // 连接其余各圈顶点。
    const ringSize = panelSegments + 1;
    for (let ring = 0; ring < radialSegments - 1; ring += 1) {
      const innerStart = 1 + ring * ringSize;
      const outerStart = innerStart + ringSize;

      for (let panelStep = 0; panelStep < panelSegments; panelStep += 1) {
        const innerLeft = innerStart + panelStep;
        const innerRight = innerLeft + 1;
        const outerLeft = outerStart + panelStep;
        const outerRight = outerLeft + 1;

        indices.push(innerLeft, outerRight, outerLeft);
        indices.push(innerLeft, innerRight, outerRight);
      }
    }

    const vertexOffset = canopyPositions.length / 3;
    canopyPositions.push(...positions);
    canopyUvs.push(...uvs);
    indices.forEach((index) => canopyIndices.push(index + vertexOffset));
  }

  // 所有分片合并为同一个网格，避免低垂度、高骨数时接缝漏出伞骨。
  const canopyGeometry = new THREE.BufferGeometry();
  canopyGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(canopyPositions, 3),
  );
  canopyGeometry.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(canopyUvs, 2),
  );
  canopyGeometry.setIndex(canopyIndices);
  canopyGeometry.computeVertexNormals();

  const canopySurface = new THREE.Mesh(canopyGeometry, canopyMaterial);
  canopySurface.name = "canopy-surface";
  canopySurface.castShadow = false;
  canopySurface.receiveShadow = true;
  canopy.add(canopySurface);

  umbrella.add(canopy);

  // 手柄位于中棒底端，当前先使用简单的直柄造型。
  const handleGeometry = new THREE.CylinderGeometry(
    handleRadius * 0.92,
    handleRadius,
    handleLength,
    20,
  );
  const handle = new THREE.Mesh(handleGeometry, handleMaterial);
  handle.name = "handle";
  handle.position.y = shaftBottomY + handleLength / 2;
  umbrella.add(handle);

  // 伞面负责接收骨影；其余实体零件负责投射阴影。
  umbrella.traverse((part) => {
    if (!part.isMesh || part === canopySurface) {
      return;
    }

    part.castShadow = true;
    part.receiveShadow = true;
  });

  return umbrella;
}
