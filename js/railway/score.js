/**
 * Scoring & Progress System
 * Tracks cargo deliveries, level progress, level completion rewards (completion,
 * speed, clean-run bonuses, and rank), high-score persistence, and score popups.
 */

const HIGH_SCORE_KEY = "refract_magnetic_railways_highscore";
const CLEARED_LEVELS_KEY = "refract_magnetic_railways_cleared";

function loadHighScore() {
  try {
    const val = Number(localStorage.getItem(HIGH_SCORE_KEY));
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // Ignore storage errors
  }
}

function loadClearedLevels() {
  try {
    const raw = localStorage.getItem(CLEARED_LEVELS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveClearedLevels(set) {
  try {
    localStorage.setItem(CLEARED_LEVELS_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage errors
  }
}

export function createScoreState() {
  return {
    totalScore: 0,
    highScore: loadHighScore(),
    levelScore: 0,
    deliveryScore: 0,
    deliveries: 0,
    hadCollisionInRun: false,
    clearedLevels: loadClearedLevels(),
    popups: [], // { x, y, text, color, life }
  };
}

export function resetLevelScore(scoreState) {
  scoreState.levelScore = 0;
  scoreState.deliveryScore = 0;
}

export function markRunCollision(scoreState) {
  scoreState.hadCollisionInRun = true;
}

export function resetRunCleanFlag(scoreState) {
  scoreState.hadCollisionInRun = false;
}

export function addPoints(scoreState, points, x, y, label, color = "#34d399") {
  scoreState.totalScore += points;
  scoreState.levelScore += points;
  if (scoreState.totalScore > scoreState.highScore) {
    scoreState.highScore = scoreState.totalScore;
    saveHighScore(scoreState.highScore);
  }

  if (typeof x === "number" && typeof y === "number") {
    scoreState.popups.push({
      x,
      y: y - 24,
      text: `+${points} ${label}`,
      color,
      life: 1,
    });
  }
}

export function awardDelivery(scoreState, level, position) {
  const points = 200 + level.id * 50;
  scoreState.deliveries += 1;
  scoreState.deliveryScore += points;
  addPoints(scoreState, points, position.x, position.y, "DELIVERY", "#34d399");
  return points;
}

export function awardPuzzleCompletion(scoreState, level, elapsedSeconds, position) {
  const completionBonus = level.id * 400;
  const speedBonus = Math.max(0, Math.round((35 - elapsedSeconds) * 15));
  const cleanBonus = scoreState.hadCollisionInRun ? 0 : 150;
  const totalBonus = completionBonus + speedBonus + cleanBonus;

  scoreState.clearedLevels.add(level.id);
  saveClearedLevels(scoreState.clearedLevels);

  addPoints(scoreState, totalBonus, position.x, position.y - 26, "PUZZLE CLEAR!", "#facc15");

  const rank =
    cleanBonus > 0 && speedBonus >= 150 ? "S" : cleanBonus > 0 ? "A" : "B";

  scoreState.hadCollisionInRun = false;

  return {
    deliveryScore: scoreState.deliveryScore,
    completionBonus,
    speedBonus,
    cleanBonus,
    totalEarned: scoreState.levelScore,
    rank,
    clearedCount: scoreState.clearedLevels.size,
  };
}

export function updateScorePopups(scoreState, dt) {
  for (let i = scoreState.popups.length - 1; i >= 0; i -= 1) {
    const popup = scoreState.popups[i];
    popup.y -= dt * 24;
    popup.life -= dt * 0.7;
    if (popup.life <= 0) {
      scoreState.popups.splice(i, 1);
    }
  }
}

export function drawScorePopups(ctx, scoreState) {
  scoreState.popups.forEach((popup) => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, popup.life * 1.4);
    ctx.fillStyle = "rgba(7, 11, 20, 0.92)";
    ctx.strokeStyle = popup.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(popup.x - 68, popup.y - 12, 136, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = popup.color;
    ctx.font = "800 10.5px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(popup.text, popup.x, popup.y);
    ctx.restore();
  });
}
