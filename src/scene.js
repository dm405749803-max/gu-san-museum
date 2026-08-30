import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * 创建调参台使用的 3D 展台。
 */
export function createScene(container) {
  // 正式页面可以通过 HTML 上的 data 属性调整构图；
  // 没有填写时继续使用调参台原来的设置。
  const readNumber = (name, fallback) => {
    const value = Number(container.dataset[name]);
    return Number.isFinite(value) ? value : fallback;
  };
  const readVector = (name, fallback) => {
    const values = (container.dataset[name] ?? "")
      .split(",")
      .map(Number);
    return values.length === 3 && values.every(Number.isFinite)
      ? values
      : fallback;
  };

  const transparentBackground =
    container.dataset.sceneBackground === "transparent";
  const cameraPosition = readVector("cameraPosition", [4.6, -2, 5.6]);
  const cameraTarget = readVector("cameraTarget", [0, 1.35, 0]);
  const defaultKeyLightAngle = readNumber("keyLightAngle", -40);
  const defaultKeyLightIntensity = readNumber("keyLightIntensity", 8);
  const ambientLightIntensity = readNumber("ambientLightIntensity", 0.9);
  const fillLightIntensity = readNumber("fillLightIntensity", 0.3);
  const environmentIntensity = readNumber("environmentIntensity", null);
  const shadowMapSize = readNumber("shadowMapSize", 1024);
  const shadowNormalBias = readNumber("shadowNormalBias", 0.03);
  const fitCameraOnMobile = container.dataset.mobileCamera === "fit";

  const scene = new THREE.Scene();
  scene.background = transparentBackground
    ? null
    : new THREE.Color(0x18201c);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(...cameraPosition);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: transparentBackground,
  });
  if (transparentBackground) {
    renderer.setClearColor(0x000000, 0);
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // 给透光伞面提供可被折射的柔和环境光，背景仍保持深色。
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const environmentTexture = pmremGenerator.fromScene(
    new RoomEnvironment(),
    0.04,
  ).texture;
  scene.environment = environmentTexture;
  scene.environmentIntensity = 0.8;
  pmremGenerator.dispose();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(...cameraTarget);
  controls.minDistance = 3.5;
  controls.maxDistance = 12;
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.update();

  const ambientLight = new THREE.HemisphereLight(
    0xfff1d0,
    0x725035,
    ambientLightIntensity,
  );
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffe0a3, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = shadowNormalBias;
  keyLight.shadow.camera.left = -4;
  keyLight.shadow.camera.right = 4;
  keyLight.shadow.camera.top = 4;
  keyLight.shadow.camera.bottom = -4;
  keyLight.target.position.set(0, 0.7, 0);
  scene.add(keyLight, keyLight.target);

  // 0° 表示主光正对伞的后方，负数向左，正数向右。
  const setKeyLight = (angleDegrees = -40, intensity = 8) => {
    const angle = THREE.MathUtils.degToRad(angleDegrees);
    const distance = 7;

    keyLight.position.set(
      Math.sin(angle) * distance,
      6.5,
      -Math.cos(angle) * distance,
    );
    keyLight.intensity = intensity;
    scene.environmentIntensity =
      environmentIntensity ?? 0.12 + intensity * 0.085;
  };
  setKeyLight(defaultKeyLightAngle, defaultKeyLightIntensity);

  const fillLight = new THREE.DirectionalLight(
    0x8fa9b5,
    fillLightIntensity,
  );
  fillLight.position.set(4, 2, -3);
  scene.add(fillLight);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(4.6, 64),
    new THREE.MeshStandardMaterial({
      color: 0x26332c,
      roughness: 0.96,
      metalness: 0,
      transparent: transparentBackground,
      opacity: transparentBackground ? 0.36 : 1,
    }),
  );
  floor.name = "lab-floor";
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.02;
  floor.receiveShadow = true;
  scene.add(floor);

  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;

    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);

    if (fitCameraOnMobile) {
      // 竖屏横向视野较窄，只在此时把相机沿当前观察方向后移。
      // 用户触摸旋转后的方向会保留，不会被重置成初始角度。
      const nextCameraFit = aspect < 0.9 ? 0.9 / aspect : 1;
      const cameraOffset = camera.position.clone().sub(controls.target);
      cameraOffset.multiplyScalar(nextCameraFit / camera.userData.fitScale);
      camera.position.copy(controls.target).add(cameraOffset);
      camera.userData.fitScale = nextCameraFit;
    }
  };

  camera.userData.fitScale = 1;
  resize();
  window.addEventListener("resize", resize);

  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  return {
    scene,
    camera,
    renderer,
    controls,
    resize,
    setKeyLight,
    dispose() {
      window.removeEventListener("resize", resize);
      renderer.setAnimationLoop(null);
      controls.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      environmentTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
