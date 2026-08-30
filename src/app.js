import { createScene } from "./scene.js";
import { createUmbrella } from "./umbrella.js";

const listElement = document.querySelector("#umbrella-list");
const statusElement = document.querySelector("#catalog-status");
const stageElement = document.querySelector("#stage");
const openAmountInput = document.querySelector("#open-amount");
const openAmountValue = document.querySelector("#open-amount-value");
const canopyTextureSelect = document.querySelector("#canopy-texture");
const cultureContent = document.querySelector("#culture-content");
const cultureTabs = [...document.querySelectorAll(".culture-tab")];
const lightAngleInput = document.querySelector("#light-angle");
const lightIntensityInput = document.querySelector("#light-intensity");
const lightTemperatureInput = document.querySelector("#light-temperature");
const lightAngleValue = document.querySelector("#light-angle-value");
const lightIntensityValue = document.querySelector("#light-intensity-value");
const lightTemperatureValue = document.querySelector(
  "#light-temperature-value",
);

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
const UMBRELLA_ROTATION_SPEED = 0.08;
const PATTERN_TRANSITION_DURATION = 400;

const stage = createScene(stageElement);
const keyLight = stage.scene.children.find(
  (object) => object.isDirectionalLight && object.castShadow,
);
let selectedUmbrella = null;
let umbrellaModel = null;
let previousFrameTime = performance.now();
let activeCultureTab = "shape";
let patternTransitionId = 0;

function colorTemperatureToCss(kelvin) {
  const temperature = Math.min(7500, Math.max(2500, kelvin)) / 100;
  const red =
    temperature <= 66
      ? 255
      : 329.7 * (temperature - 60) ** -0.133;
  const green =
    temperature <= 66
      ? 99.47 * Math.log(temperature) - 161.12
      : 288.12 * (temperature - 60) ** -0.0755;
  const blue =
    temperature >= 66
      ? 255
      : temperature <= 19
        ? 0
        : 138.52 * Math.log(temperature - 10) - 305.04;
  const clampChannel = (value) =>
    Math.round(Math.min(255, Math.max(0, value)));

  return `rgb(${clampChannel(red)}, ${clampChannel(green)}, ${clampChannel(blue)})`;
}

function updateTemporaryLighting() {
  const angle = Number(lightAngleInput.value);
  const intensity = Number(lightIntensityInput.value);
  const temperature = Number(lightTemperatureInput.value);

  stage.setKeyLight(angle, intensity);
  keyLight.color.setStyle(colorTemperatureToCss(temperature));

  lightAngleValue.value = `${Math.round(angle)}°`;
  lightIntensityValue.value = intensity.toFixed(1);
  lightTemperatureValue.value = `${Math.round(temperature)}K`;
}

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

function rebuildUmbrella({ keepPatternTransition = false } = {}) {
  if (!selectedUmbrella) {
    return;
  }

  if (!keepPatternTransition) {
    patternTransitionId += 1;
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

function getCanopyMaterial(model) {
  return model?.getObjectByName("canopy-surface")?.material ?? null;
}

function setCanopyOpacity(model, opacity) {
  const material = getCanopyMaterial(model);

  if (!material) {
    return;
  }

  material.opacity = opacity;
  material.transparent = true;
  material.depthWrite = false;
  material.needsUpdate = true;
}

function restoreCanopyMaterial(model) {
  const material = getCanopyMaterial(model);

  if (!material) {
    return;
  }

  material.opacity = 1;
  material.transparent = false;
  material.depthWrite = true;
  material.needsUpdate = true;
}

function animateCanopyOpacity(model, targetOpacity, duration, transitionId) {
  const material = getCanopyMaterial(model);

  if (!material) {
    return Promise.resolve(false);
  }

  const startOpacity = material.opacity;
  const startTime = performance.now();
  setCanopyOpacity(model, startOpacity);

  return new Promise((resolve) => {
    const updateOpacity = (time) => {
      if (transitionId !== patternTransitionId || model !== umbrellaModel) {
        resolve(false);
        return;
      }

      const progress = Math.min((time - startTime) / duration, 1);
      const easedProgress = progress * progress * (3 - 2 * progress);
      material.opacity =
        startOpacity + (targetOpacity - startOpacity) * easedProgress;

      if (progress < 1) {
        requestAnimationFrame(updateOpacity);
        return;
      }

      resolve(true);
    };

    requestAnimationFrame(updateOpacity);
  });
}

function preloadPattern(path) {
  if (!path) {
    return Promise.resolve();
  }

  const image = new Image();
  image.src = path;

  if (typeof image.decode === "function") {
    return image.decode().catch(() => undefined);
  }

  return new Promise((resolve) => {
    image.addEventListener("load", resolve, { once: true });
    image.addEventListener("error", resolve, { once: true });
  });
}

async function transitionCanopyPattern() {
  if (!selectedUmbrella || !umbrellaModel) {
    rebuildUmbrella();
    return;
  }

  const transitionId = ++patternTransitionId;
  const selectedPattern = canopyTextureSelect.value || null;
  const halfDuration = PATTERN_TRANSITION_DURATION / 2;

  await preloadPattern(selectedPattern);
  if (transitionId !== patternTransitionId) {
    return;
  }

  const fadedOut = await animateCanopyOpacity(
    umbrellaModel,
    0,
    halfDuration,
    transitionId,
  );
  if (!fadedOut) {
    return;
  }

  rebuildUmbrella({ keepPatternTransition: true });
  const newModel = umbrellaModel;
  setCanopyOpacity(newModel, 0);

  const fadedIn = await animateCanopyOpacity(
    newModel,
    1,
    halfDuration,
    transitionId,
  );
  if (fadedIn) {
    restoreCanopyMaterial(newModel);
  }
}

function createCultureFact(fact) {
  if (!fact?.text) {
    return null;
  }

  const paragraph = document.createElement("p");
  paragraph.className = "culture-fact";
  paragraph.textContent = fact.text;

  if (fact.level) {
    const level = document.createElement("span");
    level.className = "fact-level";
    level.textContent = fact.level;
    paragraph.append(level);
  }

  return paragraph;
}

function renderCultureFacts(facts) {
  const container = document.createElement("div");
  container.className = "culture-facts";

  facts.forEach((fact) => {
    const paragraph = createCultureFact(fact);
    if (paragraph) {
      container.append(paragraph);
    }
  });

  cultureContent.replaceChildren(container);
}

function renderCraftSteps(steps) {
  const list = document.createElement("ol");
  list.className = "craft-list";

  steps.forEach((step) => {
    const item = document.createElement("li");
    const image = document.createElement("img");
    const heading = document.createElement("h2");
    const description = document.createElement("p");

    item.className = "craft-step";
    image.src = step.image;
    image.alt = step.name;
    image.loading = "lazy";
    heading.textContent = step.name;
    description.textContent = step.desc;

    if (step.level) {
      const level = document.createElement("span");
      level.className = "craft-level";
      level.textContent = step.level;
      heading.append(level);
    }

    item.append(image, heading, description);
    list.append(item);
  });

  cultureContent.replaceChildren(list);
}

function renderCulture(umbrella) {
  if (!umbrella) {
    return;
  }

  if (activeCultureTab === "craft") {
    renderCraftSteps(umbrella.craftSteps);
    return;
  }

  if (activeCultureTab === "pattern") {
    renderCultureFacts([
      umbrella.culture.patternTheme,
      umbrella.culture.patternMeaning,
    ]);
    return;
  }

  renderCultureFacts([
    umbrella.culture.shape,
    umbrella.culture.size,
    umbrella.culture.materials,
  ]);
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
  renderCulture(umbrella);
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

canopyTextureSelect.addEventListener("change", transitionCanopyPattern);

[lightAngleInput, lightIntensityInput, lightTemperatureInput].forEach(
  (input) => {
    input.addEventListener("input", updateTemporaryLighting);
  },
);

cultureTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    activeCultureTab = tab.dataset.cultureTab;

    cultureTabs.forEach((entry) => {
      const isActive = entry === tab;
      entry.setAttribute("aria-selected", String(isActive));
      entry.tabIndex = isActive ? 0 : -1;
    });

    cultureContent.setAttribute("aria-labelledby", tab.id);
    renderCulture(selectedUmbrella);
  });
});

function animate(time) {
  const elapsedSeconds = Math.min((time - previousFrameTime) / 1000, 0.1);
  previousFrameTime = time;

  if (umbrellaModel) {
    umbrellaModel.rotation.y += elapsedSeconds * UMBRELLA_ROTATION_SPEED;
  }

  requestAnimationFrame(animate);
}

fillPatternOptions();
updateTemporaryLighting();
loadCatalog();
requestAnimationFrame(animate);
