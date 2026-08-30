import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * 创建调参台使用的 3D 展台。
 */
export function createScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x18201c);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(4.6, -2, 5.6);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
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
  controls.target.set(0, 1.35, 0);
  controls.minDistance = 3.5;
  controls.maxDistance = 12;
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.update();

  const ambientLight = new THREE.HemisphereLight(0xfff1d0, 0x725035, 0.9);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffe0a3, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.03;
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
    scene.environmentIntensity = 0.12 + intensity * 0.085;
  };
  setKeyLight();

  const fillLight = new THREE.DirectionalLight(0x8fa9b5, 0.3);
  fillLight.position.set(4, 2, -3);
  scene.add(fillLight);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(4.6, 64),
    new THREE.MeshStandardMaterial({
      color: 0x26332c,
      roughness: 0.96,
      metalness: 0,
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

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };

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
