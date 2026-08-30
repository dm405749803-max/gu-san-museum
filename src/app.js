import { createScene } from "./scene.js";
import { createUmbrella } from "./umbrella.js";

const listElement = document.querySelector("#umbrella-list");
const statusElement = document.querySelector("#catalog-status");
const stageElement = document.querySelector("#stage");
const openAmountInput = document.querySelector("#open-amount");
const openAmountValue = document.querySelector("#open-amount-value");
const canopyTextureSelect = document.querySelector("#canopy-texture");

const patternPaths = [
  "./assets/patterns/peony-crimson.png",
  "./assets/patterns/westlake-ink.png",
  "./assets/patterns/plum-ink.png",
  "./assets/patterns/lotus-scroll.png",
  "./assets/patterns/crane-cloud.png",
  "./assets/patterns/bat-fortune.png",
  "./assets/patterns/rain-bamboo.png",
  "./assets/patterns/cloud-thunder.png",
];

const stage = createScene(stageElement);
let selectedUmbrella = null;
let umbrellaModel = null;
let previousFrameTime = performance.now();

function fillPatternOptions() {
  const noPatternOption = document.createElement("option");
  noPatternOption.value = "";
  noPatternOption.textContent = "无纹样";
  canopyTextureSelect.append(noPatternOption);

  patternPaths.forEach((path) => {
    const option = document.createElement("option");
    option.value = path;
    option.textContent = path.split("/").pop();
    canopyTextureSelect.append(option);
  });
}

function disposeUmbrella() {
  if (!umbrellaModel) {
    return;
  }

  const geometries = new Set();
  const materials = new Set();

  umbrellaModel.traverse((part) => {
    if (part.geometry) {
      geometries.add(part.geometry);
    }

    if (part.material) {
      const partMaterials = Array.isArray(part.material)
        ? part.material
        : [part.material];
      partMaterials.forEach((material) => materials.add(material));
    }
  });

  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  stage.scene.remove(umbrellaModel);
  umbrellaModel = null;
}

function rebuildUmbrella() {
  if (!selectedUmbrella) {
    return;
  }

  const rotation = umbrellaModel?.rotation.y ?? 0;
  disposeUmbrella();

  umbrellaModel = createUmbrella({
    ...selectedUmbrella.geometry,
    ...selectedUmbrella.material,
    openAmount: Number(openAmountInput.value),
    canopyTexture: canopyTextureSelect.value || null,
  });
  umbrellaModel.rotation.y = rotation;
  stage.scene.add(umbrellaModel);
}

function selectUmbrella(umbrella) {
  selectedUmbrella = umbrella;
  openAmountInput.value = String(umbrella.geometry.openAmount);
  openAmountValue.value = Number(openAmountInput.value).toFixed(2);
  canopyTextureSelect.value = umbrella.material.canopyTexture || "";

  listElement.querySelectorAll(".umbrella-button").forEach((button) => {
    button.setAttribute(
      "aria-current",
      String(button.dataset.umbrellaId === umbrella.id),
    );
  });

  rebuildUmbrella();
}

function createCatalogItem(umbrella, index) {
  const item = document.createElement("li");
  const button = document.createElement("button");
  const name = document.createElement("span");
  const metaParts = [umbrella.alias, umbrella.origin].filter(Boolean);

  button.className = "umbrella-button";
  button.type = "button";
  button.dataset.umbrellaId = umbrella.id;
  button.setAttribute("aria-current", index === 0 ? "true" : "false");

  name.className = "umbrella-name";
  name.textContent = umbrella.name;
  button.append(name);

  if (metaParts.length > 0) {
    const meta = document.createElement("span");
    meta.className = "umbrella-meta";
    meta.textContent = metaParts.join(" · ");
    button.append(meta);
  }

  button.addEventListener("click", () => {
    selectUmbrella(umbrella);
  });

  item.append(button);
  return item;
}

async function loadCatalog() {
  try {
    const response = await fetch("./data/umbrellas.json");

    if (!response.ok) {
      throw new Error(`读取伞数据失败：${response.status}`);
    }

    const umbrellas = await response.json();
    const fragment = document.createDocumentFragment();

    umbrellas.forEach((umbrella, index) => {
      fragment.append(createCatalogItem(umbrella, index));
    });

    listElement.replaceChildren(fragment);
    selectUmbrella(umbrellas[0]);
  } catch (error) {
    statusElement.textContent = error.message;
    statusElement.hidden = false;
    console.error(error);
  }
}

openAmountInput.addEventListener("input", () => {
  openAmountValue.value = Number(openAmountInput.value).toFixed(2);
  rebuildUmbrella();
});

canopyTextureSelect.addEventListener("change", rebuildUmbrella);

function animate(time) {
  const elapsedSeconds = Math.min((time - previousFrameTime) / 1000, 0.1);
  previousFrameTime = time;

  if (umbrellaModel) {
    umbrellaModel.rotation.y += elapsedSeconds * 0.16;
  }

  requestAnimationFrame(animate);
}

fillPatternOptions();
loadCatalog();
requestAnimationFrame(animate);
