import { GAME_CONFIG } from "./config.js";
import { Game } from "./game.js";

const loadingScreen = document.getElementById("loading-screen");
const loadingStatus = document.getElementById("loading-status");
const loadingPercent = document.getElementById("loading-percent");
const loadingBarFill = document.getElementById("loading-bar-fill");
const startBtn = document.getElementById("start-btn");
const gameContainer = document.getElementById("game-container");
const gameCanvas = document.getElementById("game-canvas");

const game = new Game(gameCanvas);

function runLoadingSequence() {
  const steps = GAME_CONFIG.loadingSteps;
  let index = 0;

  const advanceStep = () => {
    if (index >= steps.length) {
      startBtn.disabled = false;
      startBtn.textContent = "LAUNCH RAILWAY";
      return;
    }

    const { progress, label } = steps[index];
    loadingStatus.textContent = label;
    loadingPercent.textContent = `${progress}%`;
    loadingBarFill.style.width = `${progress}%`;
    index += 1;

    const delay = index === steps.length ? 300 : 380;
    window.setTimeout(advanceStep, delay);
  };

  window.setTimeout(advanceStep, 220);
}

startBtn.addEventListener("click", () => {
  gameContainer.classList.remove("hidden");
  game.init();
  game.start();

  loadingScreen.classList.add("fade-out");
  window.setTimeout(() => {
    loadingScreen.remove();
  }, 600);
});

runLoadingSequence();
