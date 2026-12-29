import { SoundEngine } from "./audio/soundEngine.js";
import { GAME_CONFIG } from "./config.js";
import { Game } from "./game.js";
import { LEVELS } from "./railway/levels.js";

const loadingScreen = document.getElementById("loading-screen");
const loadingStatus = document.getElementById("loading-status");
const loadingPercent = document.getElementById("loading-percent");
const loadingBarFill = document.getElementById("loading-bar-fill");
const startBtn = document.getElementById("start-btn");

const mainMenu = document.getElementById("main-menu");
const menuButtons = Array.from(document.querySelectorAll(".menu-btn"));
const modalInstructions = document.getElementById("modal-instructions");
const modalLevels = document.getElementById("modal-levels");
const levelSelectGrid = document.getElementById("level-select-grid");
const modalSettings = document.getElementById("modal-settings");
const modalExit = document.getElementById("modal-exit");
const exitMessage = document.getElementById("exit-message");
const confirmExitBtn = document.getElementById("confirm-exit-btn");

const volumeInput = document.getElementById("setting-volume");
const volumeValue = document.getElementById("setting-volume-value");
const sfxInput = document.getElementById("setting-sfx");
const gridInput = document.getElementById("setting-grid");
const qualityInput = document.getElementById("setting-quality");
const resetSettingsBtn = document.getElementById("reset-settings-btn");

const gameContainer = document.getElementById("game-container");
const gameCanvas = document.getElementById("game-canvas");
const backToMenuBtn = document.getElementById("back-to-menu-btn");

let settings = loadSettings();
const soundEngine = new SoundEngine(settings);
const game = new Game(gameCanvas, { showGrid: settings.showGrid, soundEngine });

function loadSettings() {
  try {
    const raw = localStorage.getItem(GAME_CONFIG.storageKeys.settings);
    if (!raw) return { ...GAME_CONFIG.defaultSettings };
    return { ...GAME_CONFIG.defaultSettings, ...JSON.parse(raw) };
  } catch {
    return { ...GAME_CONFIG.defaultSettings };
  }
}

function saveSettings() {
  try {
    localStorage.setItem(GAME_CONFIG.storageKeys.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

function applySettings() {
  volumeInput.value = String(settings.volume);
  volumeValue.textContent = `${settings.volume}%`;
  sfxInput.checked = Boolean(settings.sfx);
  gridInput.checked = Boolean(settings.showGrid);
  qualityInput.value = settings.quality;

  document.body.classList.toggle("fx-minimal", settings.quality === "minimal");
  game.setShowGrid(settings.showGrid);
  soundEngine.updateSettings(settings);
}

function runLoadingSequence() {
  const steps = GAME_CONFIG.loadingSteps;
  let index = 0;

  const advanceStep = () => {
    if (index >= steps.length) {
      startBtn.disabled = false;
      startBtn.textContent = "ENTER MAIN MENU";
      return;
    }

    const { progress, label } = steps[index];
    loadingStatus.textContent = label;
    loadingPercent.textContent = `${progress}%`;
    loadingBarFill.style.width = `${progress}%`;
    index += 1;

    const delay = index === steps.length ? 260 : 340;
    window.setTimeout(advanceStep, delay);
  };

  window.setTimeout(advanceStep, 200);
}

function showMainMenu() {
  mainMenu.classList.remove("hidden");
  mainMenu.setAttribute("aria-hidden", "false");
  menuButtons[0]?.focus();
}

function hideMainMenu() {
  mainMenu.classList.add("hidden");
  mainMenu.setAttribute("aria-hidden", "true");
}

function openModal(modal) {
  closeAllModals();
  modal.classList.remove("hidden");
}

function closeAllModals() {
  modalInstructions.classList.add("hidden");
  modalLevels.classList.add("hidden");
  modalSettings.classList.add("hidden");
  modalExit.classList.add("hidden");
}

function hasOpenModal() {
  return (
    !modalInstructions.classList.contains("hidden") ||
    !modalLevels.classList.contains("hidden") ||
    !modalSettings.classList.contains("hidden") ||
    !modalExit.classList.contains("hidden")
  );
}

function getClearedLevelIds() {
  try {
    const raw = localStorage.getItem("refract_magnetic_railways_cleared");
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function renderLevelSelectGrid() {
  if (!levelSelectGrid) return;
  const cleared = getClearedLevelIds();
  levelSelectGrid.innerHTML = "";

  LEVELS.forEach((level, idx) => {
    const isCleared = cleared.has(level.id);
    const card = document.createElement("button");
    card.type = "button";
    card.className = "level-card";
    card.innerHTML = `
      <span class="level-card__top">
        <span class="level-card__num">${level.badge}</span>
        <span class="level-card__status ${isCleared ? "is-cleared" : ""}">${isCleared ? "✓ CLEARED" : "READY"}</span>
      </span>
      <span class="level-card__title">${level.title}</span>
      <span class="level-card__desc">${level.tip}</span>
    `;
    card.addEventListener("click", () => {
      soundEngine.playMenuClick();
      startGame(idx);
    });
    levelSelectGrid.appendChild(card);
  });
}

function startGame(levelIndex = 0) {
  closeAllModals();
  hideMainMenu();
  gameContainer.classList.remove("hidden");
  game.init(levelIndex);
  game.start();
}

function returnToMenu() {
  game.stop();
  gameContainer.classList.add("hidden");
  showMainMenu();
}

startBtn.addEventListener("click", () => {
  soundEngine.playMenuClick();
  showMainMenu();
  loadingScreen.classList.add("fade-out");
  window.setTimeout(() => {
    loadingScreen.remove();
  }, 550);
});

menuButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    soundEngine.playMenuClick();
    const action = btn.dataset.action;
    if (action === "play") startGame(0);
    if (action === "levels") {
      renderLevelSelectGrid();
      openModal(modalLevels);
    }
    if (action === "instructions") openModal(modalInstructions);
    if (action === "settings") openModal(modalSettings);
    if (action === "exit") {
      exitMessage.textContent = "Power down the magnetic grid and end your current session?";
      confirmExitBtn.disabled = false;
      openModal(modalExit);
    }
  });
});

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", closeAllModals);
});

[modalInstructions, modalLevels, modalSettings, modalExit].forEach((backdrop) => {
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeAllModals();
  });
});

volumeInput.addEventListener("input", () => {
  settings.volume = Number(volumeInput.value);
  volumeValue.textContent = `${settings.volume}%`;
  saveSettings();
});

sfxInput.addEventListener("change", () => {
  settings.sfx = sfxInput.checked;
  saveSettings();
});

gridInput.addEventListener("change", () => {
  settings.showGrid = gridInput.checked;
  applySettings();
  saveSettings();
});

qualityInput.addEventListener("change", () => {
  settings.quality = qualityInput.value;
  applySettings();
  saveSettings();
});

resetSettingsBtn.addEventListener("click", () => {
  settings = { ...GAME_CONFIG.defaultSettings };
  applySettings();
  saveSettings();
});

confirmExitBtn.addEventListener("click", () => {
  window.close();
  exitMessage.textContent = "Magnetic grid powered down. You may safely close this browser tab.";
  confirmExitBtn.disabled = true;
});

backToMenuBtn.addEventListener("click", returnToMenu);

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (hasOpenModal()) {
      closeAllModals();
      return;
    }
    if (!gameContainer.classList.contains("hidden")) {
      returnToMenu();
      return;
    }
  }

  if (mainMenu.classList.contains("hidden") || hasOpenModal()) return;

  const currentIndex = menuButtons.indexOf(document.activeElement);
  if (event.key === "ArrowDown") {
    event.preventDefault();
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % menuButtons.length;
    menuButtons[nextIndex].focus();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    const prevIndex = currentIndex <= 0 ? menuButtons.length - 1 : currentIndex - 1;
    menuButtons[prevIndex].focus();
  }
});

applySettings();
runLoadingSequence();
