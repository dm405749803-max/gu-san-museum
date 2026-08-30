import * as THREE from "three";

/**
 * 按参数创建一把油纸伞。
 *
 * 当前阶段默认完全张开。openAmount 只决定下巢的位置，
 * 伞面和伞骨的完整开合联动将在后续实现。
 */
export function createUmbrella(params = {}) {
  const ribCount = Math.max(6, Math.floor(params.ribCount ?? 24));
  const openAmount = THREE.MathUtils.clamp(params.openAmount ?? 1, 0, 1);

  const canopyRadius = params.canopyRadius ?? 2.2;
  const canopyDrop = params.canopyDrop ?? 0.72;
  const canopyRise = params.canopyRise ?? 0.1;
  const radialSegments = Math.max(2, Math.floor(params.radialSegments ?? 8));
  const panelSegments = Math.max(1, Math.floor(params.panelSegments ?? 4));

  const shaftLength = params.shaftLength ?? 4;
  const shaftRadius = params.shaftRadius ?? 0.035;
  const ribRadius = params.ribRadius ?? 0.018;
  const stretcherRadius = params.stretcherRadius ?? 0.014;
  const stretcherAttach = THREE.MathUtils.clamp(
    params.stretcherAttach ?? 0.5,
    0.1,
    0.9,
  );

  const upperHubRadius = params.upperHubRadius ?? 0.11;
  const upperHubHeight = params.upperHubHeight ?? 0.18;
  const lowerHubRadius = params.lowerHubRadius ?? 0.12;
  const lowerHubHeight = params.lowerHubHeight ?? 0.22;
  const lowerHubOpenOffset = params.lowerHubOpenOffset ?? 1.15;
  const lowerHubClosedOffset = params.lowerHubClosedOffset ?? 2;

  const handleLength = params.handleLength ?? 0.65;
  const handleRadius = params.handleRadius ?? 0.09;

  const canopyColor = params.canopyColor ?? 0xc9a86a;
  const shaftColor = params.shaftColor ?? 0x493426;
  const ribColor = params.ribColor ?? 0x657352;
  const hubColor = params.hubColor ?? 0x75543a;
  const handleColor = params.handleColor ?? 0x563522;

  const umbrella = new THREE.Group();
  umbrella.name = "umbrella";

  const canopyMaterial = new THREE.MeshStandardMaterial({
    color: canopyColor,
    roughness: 0.82,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const shaftMaterial = new THREE.MeshStandardMaterial({
    color: shaftColor,
    roughness: 0.72,
    metalness: 0,
  });
  const ribMaterial = new THREE.MeshStandardMaterial({
    color: ribColor,
    roughness: 0.78,
    metalness: 0,
  });
  const hubMaterial = new THREE.MeshStandardMaterial({
    color: hubColor,
    roughness: 0.72,
    metalness: 0,
  });
  const handleMaterial = new THREE.MeshStandardMaterial({
    color: handleColor,
    roughness: 0.76,
    metalness: 0,
  });

  const shaftTopY = shaftLength / 2;
  const shaftBottomY = -shaftLength / 2;
  const canopyEdgeY = shaftTopY - canopyDrop;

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
  upperHub.position.y = shaftTopY - upperHubHeight / 2;
  umbrella.add(upperHub);

  // 下巢在张开时靠近上巢，在收拢时沿中棒向下移动。
  const lowerHubClosedY = shaftTopY - lowerHubClosedOffset;
  const lowerHubOpenY = shaftTopY - lowerHubOpenOffset;
  const lowerHubY = THREE.MathUtils.lerp(
    lowerHubClosedY,
    lowerHubOpenY,
    openAmount,
  );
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
  const ribStartY = shaftTopY - upperHubHeight * 0.72;

  for (let index = 0; index < ribCount; index += 1) {
    const angle = (index / ribCount) * Math.PI * 2;
    const ribStart = new THREE.Vector3(0, ribStartY, 0);
    const ribEnd = new THREE.Vector3(
      Math.cos(angle) * canopyRadius,
      canopyEdgeY,
      Math.sin(angle) * canopyRadius,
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
      ribStart,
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

  for (let panelIndex = 0; panelIndex < ribCount; panelIndex += 1) {
    const startAngle = (panelIndex / ribCount) * Math.PI * 2;
    const endAngle = ((panelIndex + 1) / ribCount) * Math.PI * 2;
    const positions = [0, shaftTopY, 0];
    const indices = [];

    for (let radialStep = 1; radialStep <= radialSegments; radialStep += 1) {
      const radialRatio = radialStep / radialSegments;
      const radius = canopyRadius * radialRatio;

      for (let panelStep = 0; panelStep <= panelSegments; panelStep += 1) {
        const panelRatio = panelStep / panelSegments;
        const angle = THREE.MathUtils.lerp(startAngle, endAngle, panelRatio);
        const sag =
          canopyRise *
          Math.sin(Math.PI * radialRatio) *
          Math.sin(Math.PI * panelRatio);
        const y = shaftTopY - canopyDrop * radialRatio - sag;

        positions.push(
          Math.cos(angle) * radius,
          y,
          Math.sin(angle) * radius,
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

    const panelGeometry = new THREE.BufferGeometry();
    panelGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    panelGeometry.setIndex(indices);
    panelGeometry.computeVertexNormals();

    const panel = new THREE.Mesh(panelGeometry, canopyMaterial);
    panel.name = `canopy-panel-${panelIndex + 1}`;
    canopy.add(panel);
  }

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

  return umbrella;
}
