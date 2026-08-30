import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * 创建调参台使用的 3D 展台。
 */
export function createScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x18201c);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(5.8, 3.4, 6.6);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0.25, 0);
  controls.minDistance = 3.5;
  controls.maxDistance = 12;
  controls.maxPolarAngle = Math.PI * 0.92;

  const ambientLight = new THREE.HemisphereLight(0xfff1d0, 0x24342b, 1.8);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffe0a3, 3.2);
  keyLight.position.set(-4.5, 6, 4.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -4;
  keyLight.shadow.camera.right = 4;
  keyLight.shadow.camera.top = 4;
  keyLight.shadow.camera.bottom = -4;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x8fa9b5, 1.4);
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
    dispose() {
      window.removeEventListener("resize", resize);
      renderer.setAnimationLoop(null);
      controls.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
