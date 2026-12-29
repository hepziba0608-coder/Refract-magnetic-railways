import { GAME_CONFIG } from "./config.js";
import {
  checkCollisions,
  createCollisionState,
  drawCollisionImpact,
  resetCollisionState,
} from "./railway/collision.js";
import {
  awardDelivery,
  awardPuzzleCompletion,
  createScoreState,
  drawScorePopups,
  markRunCollision,
  resetLevelScore,
  resetRunCleanFlag,
  updateScorePopups,
} from "./railway/score.js";
import { CargoShuttle } from "./railway/cargo.js";
import {
  drawBackgroundElements,
  drawStations,
  drawSurroundings,
  drawTracks,
} from "./railway/environment.js";
import {
  drawInteractiveJunctions,
  toggleJunctionPolarity,
  updateMagneticJunctions,
} from "./railway/junctions.js";
import {
  LEVELS,
  createLevelManagerState,
  drawLevelDestination,
  getActiveLevel,
  getCurrentDestination,
  resetActiveLevel,
  updateActiveLevel,
} from "./railway/levels.js";
import {
  applyMagneticInfluence,
  createMagneticFields,
  cycleFieldPolarity,
  drawMagneticFields,
} from "./railway/magnetics.js";
import { createObstacleState, drawObstacles, updateObstacles } from "./railway/obstacles.js";
import {
  drawComponentPolarityLinks,
  drawStationPolarityIndicators,
  toggleComponentPolarity,
} from "./railway/polarity.js";
import {
  applyMagneticSplitting,
  createMagneticSplitters,
  cycleSplitRoute,
  drawMagneticSplitters,
  selectSplitRoute,
} from "./railway/splitter.js";
import {
  clearSwitchOverride,
  createSwitchState,
  drawActiveRouteHighlight,
  drawSwitchLevers,
  getSwitchLeverPosition,
  switchJunctionRoute,
  updateSwitchingFeedback,
} from "./railway/switching.js";
import { STATIONS, WORLD_HEIGHT, WORLD_WIDTH, createTrackNetwork } from "./railway/trackData.js";

export class Game {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.isRunning = false;
    this.animationFrameId = null;
    this.pulsePhase = 0;
    this.lastTime = 0;
    this.showGrid = options.showGrid ?? true;
    this.sound = options.soundEngine || null;
    this.showFields = true;

    this.network = createTrackNetwork();
    this.magneticFields = createMagneticFields();
    this.splitters = createMagneticSplitters();
    this.switchState = createSwitchState();
    this.obstacleState = createObstacleState();
    this.collisionState = createCollisionState();
    this.scoreState = createScoreState();
    this.levelState = createLevelManagerState();
    this.shuttle = new CargoShuttle(this.network, "top-straight", 165);
    this.hoveredJunctionId = null;
    this.hoveredSwitchId = null;
    this.hoveredFieldId = null;
    this.hoveredStationId = null;
    this.hoveredSplitHit = null;
    this.activeFieldInfo = null;
    this.viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };

    this.hudDirection = document.getElementById("hud-direction");
    this.hudSpeed = document.getElementById("hud-speed");
    this.hudMagnet = document.getElementById("hud-magnet");
    this.hudSplit = document.getElementById("hud-split");
    this.hudScore = document.getElementById("hud-score");
    this.hudHighScore = document.getElementById("hud-highscore");
    this.hudCleared = document.getElementById("hud-cleared");
    this.hudProgressText = document.getElementById("hud-progress-text");
    this.hudProgressFill = document.getElementById("hud-progress-fill");
    this.pauseBtn = document.getElementById("ctrl-pause");
    this.reverseBtn = document.getElementById("ctrl-reverse");
    this.fieldsBtn = document.getElementById("ctrl-fields");
    this.splitBtn = document.getElementById("ctrl-split");
    this.polarityBtn = document.getElementById("ctrl-polarity");
    this.switchJ1Btn = document.getElementById("ctrl-switch-j1");
    this.switchJ2Btn = document.getElementById("ctrl-switch-j2");
    this.audioBtn = document.getElementById("ctrl-audio");
    this.resetLevelBtn = document.getElementById("ctrl-reset-level");
    this.level1Btn = document.getElementById("ctrl-level-1");
    this.level2Btn = document.getElementById("ctrl-level-2");
    this.level3Btn = document.getElementById("ctrl-level-3");
    this.level4Btn = document.getElementById("ctrl-level-4");
    this.level5Btn = document.getElementById("ctrl-level-5");
    this.levelBadge = document.getElementById("level-badge");
    this.levelTip = document.getElementById("level-tip");
    this.hudLevelSubtitle = document.getElementById("hud-level-subtitle");
    this.levelCompleteModal = document.getElementById("level-complete-modal");
    this.levelCompleteTitle = document.getElementById("level-complete-title");
    this.levelCompleteSummary = document.getElementById("level-complete-summary");
    this.rewardRank = document.getElementById("reward-rank");
    this.rewardDelivery = document.getElementById("reward-delivery");
    this.rewardCompletion = document.getElementById("reward-completion");
    this.rewardSpeed = document.getElementById("reward-speed");
    this.rewardClean = document.getElementById("reward-clean");
    this.rewardTotal = document.getElementById("reward-total");
    this.levelReplayBtn = document.getElementById("level-replay-btn");
    this.levelNextBtn = document.getElementById("level-next-btn");
    this.levelMenuBtn = document.getElementById("level-menu-btn");
    this.collisionModal = document.getElementById("collision-modal");
    this.collisionTitle = document.getElementById("collision-title");
    this.collisionMessage = document.getElementById("collision-message");
    this.collisionRestartBtn = document.getElementById("collision-restart-btn");
    this.collisionMenuBtn = document.getElementById("collision-menu-btn");
    this.speedBtns = Array.from(document.querySelectorAll(".dock-btn--speed"));

    this.handleResize = this.resize.bind(this);
    this.handlePointerMove = this.onPointerMove.bind(this);
    this.handlePointerClick = this.onPointerClick.bind(this);
    this.handleKeyDown = this.onKeyDown.bind(this);
    this.handlePauseClick = () => {
      this.shuttle.togglePause();
      this.syncControlsUI();
    };
    this.handleReverseClick = () => {
      this.shuttle.reverseDirection();
      this.syncControlsUI();
    };
    this.handleFieldsClick = () => {
      this.showFields = !this.showFields;
      this.syncControlsUI();
    };
    this.handleSplitClick = () => {
      cycleSplitRoute(this.splitters[0]);
      this.sound?.playSplitSelect();
      this.syncControlsUI();
    };
    this.handlePolarityClick = () => {
      const nextPol = this.shuttle.togglePolarity();
      this.sound?.playPolarityFlip(nextPol);
      updateMagneticJunctions(this.network, this.shuttle, 0);
      this.syncControlsUI();
    };
    this.handleSwitchJ1Click = () => {
      const j1 = this.network.byId.get("junction-north");
      if (j1) {
        switchJunctionRoute(this.switchState, j1, this.network);
        this.sound?.playSwitch();
      }
      this.syncControlsUI();
    };
    this.handleSwitchJ2Click = () => {
      const j2 = this.network.byId.get("junction-south");
      if (j2) {
        switchJunctionRoute(this.switchState, j2, this.network);
        this.sound?.playSwitch();
      }
      this.syncControlsUI();
    };
    this.handleAudioClick = () => {
      this.sound?.toggleMute();
      this.syncControlsUI();
    };
    this.handleResetLevelClick = () => {
      this.levelCompleteModal?.classList.add("hidden");
      this.collisionModal?.classList.add("hidden");
      resetCollisionState(this.collisionState);
      resetLevelScore(this.scoreState);
      resetActiveLevel(
        this.levelState,
        this.network,
        this.magneticFields,
        this.splitters,
        this.switchState,
        this.shuttle
      );
      this.syncControlsUI();
    };
    this.handleLevel1Click = () => this.selectLevel(0);
    this.handleLevel2Click = () => this.selectLevel(1);
    this.handleLevel3Click = () => this.selectLevel(2);
    this.handleLevel4Click = () => this.selectLevel(3);
    this.handleLevel5Click = () => this.selectLevel(4);
    this.handleLevelNextClick = () => {
      const nextIdx = (this.levelState.levelIndex + 1) % LEVELS.length;
      this.selectLevel(nextIdx);
    };
    this.handleLevelMenuClick = () => {
      this.levelCompleteModal?.classList.add("hidden");
      this.collisionModal?.classList.add("hidden");
      document.getElementById("back-to-menu-btn")?.click();
    };
    this.handleSpeedClicks = this.speedBtns.map((btn) => {
      const handler = () => {
        const speed = Number(btn.dataset.speed);
        this.shuttle.setSpeed(speed);
        this.shuttle.setSpeedMultiplier(1);
        this.shuttle.setPaused(false);
        this.syncControlsUI();
      };
      return { btn, handler };
    });
  }

  getActiveSplitters() {
    const level = getActiveLevel(this.levelState);
    return this.splitters.slice(0, level.activeSplitterCount ?? 0);
  }

  selectLevel(index) {
    this.levelState.levelIndex = index;
    this.obstacleState.alerts.length = 0;
    resetCollisionState(this.collisionState);
    resetLevelScore(this.scoreState);
    resetRunCleanFlag(this.scoreState);
    this.levelCompleteModal?.classList.add("hidden");
    this.collisionModal?.classList.add("hidden");
    resetActiveLevel(
      this.levelState,
      this.network,
      this.magneticFields,
      this.splitters,
      this.switchState,
      this.shuttle
    );
    this.syncControlsUI();
  }

  setShowGrid(visible) {
    this.showGrid = Boolean(visible);
  }

  init(startLevelIndex = 0) {
    this.resize();
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKeyDown);
    this.canvas.addEventListener("mousemove", this.handlePointerMove);
    this.canvas.addEventListener("click", this.handlePointerClick);
    this.pauseBtn?.addEventListener("click", this.handlePauseClick);
    this.reverseBtn?.addEventListener("click", this.handleReverseClick);
    this.fieldsBtn?.addEventListener("click", this.handleFieldsClick);
    this.splitBtn?.addEventListener("click", this.handleSplitClick);
    this.polarityBtn?.addEventListener("click", this.handlePolarityClick);
    this.switchJ1Btn?.addEventListener("click", this.handleSwitchJ1Click);
    this.switchJ2Btn?.addEventListener("click", this.handleSwitchJ2Click);
    this.audioBtn?.addEventListener("click", this.handleAudioClick);
    this.resetLevelBtn?.addEventListener("click", this.handleResetLevelClick);
    this.level1Btn?.addEventListener("click", this.handleLevel1Click);
    this.level2Btn?.addEventListener("click", this.handleLevel2Click);
    this.level3Btn?.addEventListener("click", this.handleLevel3Click);
    this.level4Btn?.addEventListener("click", this.handleLevel4Click);
    this.level5Btn?.addEventListener("click", this.handleLevel5Click);
    this.levelReplayBtn?.addEventListener("click", this.handleResetLevelClick);
    this.levelNextBtn?.addEventListener("click", this.handleLevelNextClick);
    this.levelMenuBtn?.addEventListener("click", this.handleLevelMenuClick);
    this.collisionRestartBtn?.addEventListener("click", this.handleResetLevelClick);
    this.collisionMenuBtn?.addEventListener("click", this.handleLevelMenuClick);
    this.handleSpeedClicks.forEach(({ btn, handler }) => btn.addEventListener("click", handler));
    this.selectLevel(startLevelIndex);
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const scale = Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT) * 0.9;
    this.viewTransform = {
      scale,
      offsetX: (width - WORLD_WIDTH * scale) / 2,
      offsetY: (height - WORLD_HEIGHT * scale) / 2 - 12,
    };
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const { scale, offsetX, offsetY } = this.viewTransform;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  findSplitRouteAt(worldX, worldY) {
    const active = this.getActiveSplitters();
    for (let sIdx = 0; sIdx < active.length; sIdx += 1) {
      const rIdx = active[sIdx].routes.findIndex(
        (route) => Math.abs(worldX - route.badge.x) <= 44 && Math.abs(worldY - route.badge.y) <= 15
      );
      if (rIdx !== -1) return { splitterIndex: sIdx, routeIndex: rIdx };
    }
    return null;
  }

  findSwitchAt(worldX, worldY) {
    return this.network.segments.find((seg) => {
      if (seg.type !== "junction") return false;
      const pos = getSwitchLeverPosition(seg);
      return Math.abs(worldX - pos.x) <= 26 && Math.abs(worldY - pos.y) <= 16;
    });
  }

  findFieldAt(worldX, worldY) {
    return this.magneticFields.find((field) => {
      const badgeX = field.linkedJunctionId ? field.x - 44 : field.x + 36;
      const badgeY = field.linkedJunctionId ? field.y + 34 : field.y;
      return Math.abs(worldX - badgeX) <= 28 && Math.abs(worldY - badgeY) <= 16;
    });
  }

  findStationPolarityAt(worldX, worldY) {
    return STATIONS.find((station) => {
      const badgeX = station.x + station.width - 16;
      const badgeY = station.y + 14;
      return Math.hypot(worldX - badgeX, worldY - badgeY) <= 14;
    });
  }

  findJunctionAt(worldX, worldY) {
    return this.network.segments.find((seg) => {
      if (seg.type !== "junction") return false;
      return Math.hypot(worldX - seg.p0.x, worldY - seg.p0.y) <= 28;
    });
  }

  onPointerMove(event) {
    const world = this.screenToWorld(event.clientX, event.clientY);
    const splitHit = this.findSplitRouteAt(world.x, world.y);
    const switchHit = !splitHit ? this.findSwitchAt(world.x, world.y) : null;
    const fieldHit =
      !splitHit && !switchHit && this.showFields ? this.findFieldAt(world.x, world.y) : null;
    const stationHit =
      !splitHit && !switchHit && !fieldHit
        ? this.findStationPolarityAt(world.x, world.y)
        : null;
    const junctionHit =
      !splitHit && !switchHit && !fieldHit && !stationHit
        ? this.findJunctionAt(world.x, world.y)
        : null;

    this.hoveredSplitHit = splitHit;
    this.hoveredSwitchId = switchHit ? switchHit.id : null;
    this.hoveredFieldId = fieldHit ? fieldHit.id : null;
    this.hoveredStationId = stationHit ? stationHit.id : null;
    this.hoveredJunctionId = junctionHit ? junctionHit.id : null;
    this.canvas.style.cursor =
      splitHit || switchHit || fieldHit || stationHit || junctionHit ? "pointer" : "default";
  }

  onPointerClick(event) {
    const world = this.screenToWorld(event.clientX, event.clientY);
    const splitHit = this.findSplitRouteAt(world.x, world.y);
    if (splitHit) {
      const targetSplitter = this.splitters[splitHit.splitterIndex];
      selectSplitRoute(targetSplitter, splitHit.routeIndex);
      const j = this.network.byId.get(targetSplitter.junctionId);
      if (j) j.activeBranch = targetSplitter.routes[splitHit.routeIndex].junctionBranch;
      this.sound?.playSplitSelect();
      this.syncControlsUI();
      return;
    }

    const switchHit = this.findSwitchAt(world.x, world.y);
    if (switchHit) {
      switchJunctionRoute(this.switchState, switchHit, this.network);
      this.sound?.playSwitch();
      this.syncControlsUI();
      return;
    }

    const fieldHit = this.showFields ? this.findFieldAt(world.x, world.y) : null;
    if (fieldHit) {
      const pol = cycleFieldPolarity(fieldHit);
      this.sound?.playPolarityFlip(pol);
      return;
    }

    const stationHit = this.findStationPolarityAt(world.x, world.y);
    if (stationHit) {
      const pol = toggleComponentPolarity(stationHit);
      this.sound?.playPolarityFlip(pol);
      return;
    }

    const junctionHit = this.findJunctionAt(world.x, world.y);
    if (junctionHit) {
      clearSwitchOverride(this.switchState, junctionHit.id);
      const pol = toggleJunctionPolarity(junctionHit);
      this.sound?.playPolarityFlip(pol);
      updateMagneticJunctions(this.network, this.shuttle, 0);
      this.syncControlsUI();
    }
  }

  onKeyDown(event) {
    if (!this.isRunning) return;

    if (event.code === "Space") {
      event.preventDefault();
      this.shuttle.togglePause();
      this.syncControlsUI();
    } else if (event.key === "r" || event.key === "R") {
      this.shuttle.reverseDirection();
      this.syncControlsUI();
    } else if (event.key === "f" || event.key === "F") {
      this.showFields = !this.showFields;
      this.syncControlsUI();
    } else if (event.key === "q" || event.key === "Q") {
      cycleSplitRoute(this.splitters[0]);
      this.sound?.playSplitSelect();
      this.syncControlsUI();
    } else if (event.key === "w" || event.key === "W") {
      if (this.getActiveSplitters().length > 1) {
        cycleSplitRoute(this.splitters[1]);
        this.sound?.playSplitSelect();
      }
      this.syncControlsUI();
    } else if (event.key === "e" || event.key === "E") {
      if (this.getActiveSplitters().length > 2) {
        cycleSplitRoute(this.splitters[2]);
        this.sound?.playSplitSelect();
      }
      this.syncControlsUI();
    } else if (event.key === "p" || event.key === "P") {
      const nextPol = this.shuttle.togglePolarity();
      this.sound?.playPolarityFlip(nextPol);
      updateMagneticJunctions(this.network, this.shuttle, 0);
      this.syncControlsUI();
    } else if (event.key === "m" || event.key === "M") {
      this.sound?.toggleMute();
      this.syncControlsUI();
    } else if (event.key === "j" || event.key === "J") {
      const j1 = this.network.byId.get("junction-north");
      if (j1) {
        switchJunctionRoute(this.switchState, j1, this.network);
        this.sound?.playSwitch();
      }
      this.syncControlsUI();
    } else if (event.key === "k" || event.key === "K") {
      const j2 = this.network.byId.get("junction-south");
      if (j2) {
        switchJunctionRoute(this.switchState, j2, this.network);
        this.sound?.playSwitch();
      }
      this.syncControlsUI();
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      this.shuttle.setDirection(1);
      this.shuttle.setPaused(false);
      this.syncControlsUI();
    } else if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      this.shuttle.setDirection(-1);
      this.shuttle.setPaused(false);
      this.syncControlsUI();
    } else if (event.key === "1") {
      this.shuttle.setSpeed(95);
      this.syncControlsUI();
    } else if (event.key === "2") {
      this.shuttle.setSpeed(175);
      this.syncControlsUI();
    } else if (event.key === "3") {
      this.shuttle.setSpeed(275);
      this.syncControlsUI();
    }
  }

  syncControlsUI() {
    if (this.pauseBtn) {
      this.pauseBtn.textContent = this.shuttle.isPaused ? "Resume" : "Pause";
      this.pauseBtn.classList.toggle("is-active", this.shuttle.isPaused);
    }
    if (this.reverseBtn) {
      this.reverseBtn.classList.toggle("is-active", this.shuttle.direction < 0);
    }
    if (this.fieldsBtn) {
      this.fieldsBtn.classList.toggle("is-active", this.showFields);
    }
    if (this.audioBtn && this.sound) {
      this.audioBtn.textContent = this.sound.muted ? "Audio: OFF" : "Audio: ON";
      this.audioBtn.classList.toggle("is-active", !this.sound.muted);
    }
    if (this.polarityBtn) {
      this.polarityBtn.textContent = `Polarity: ${this.shuttle.polarity}`;
      this.polarityBtn.classList.toggle("is-active", this.shuttle.polarity === "-");
    }
    const j1 = this.network.byId.get("junction-north");
    const j2 = this.network.byId.get("junction-south");
    if (this.switchJ1Btn && j1) {
      this.switchJ1Btn.textContent = `J-01: ${j1.activeBranch === 0 ? "Outer" : "Central"}`;
      this.switchJ1Btn.classList.toggle("is-active", j1.activeBranch === 1);
    }
    if (this.switchJ2Btn && j2) {
      this.switchJ2Btn.textContent = `J-02: ${j2.activeBranch === 0 ? "Outer" : "Central"}`;
      this.switchJ2Btn.classList.toggle("is-active", j2.activeBranch === 1);
    }
    if (this.hudDirection) {
      this.hudDirection.textContent = this.shuttle.direction >= 0 ? "FWD" : "REV";
    }
    if (this.hudMagnet) {
      this.hudMagnet.textContent = this.activeFieldInfo
        ? `${this.activeFieldInfo.field.label} ${this.activeFieldInfo.interaction}`
        : "CLEAR";
    }
    if (this.hudSplit) {
      const activeSplitters = this.getActiveSplitters();
      if (activeSplitters.length === 0) {
        this.hudSplit.textContent = "OFF";
      } else {
        const route = activeSplitters[0].routes[activeSplitters[0].selectedIndex];
        this.hudSplit.textContent = `${route.label.toUpperCase()} ${route.strengthPct}%`;
      }
    }
    if (this.hudScore) {
      this.hudScore.textContent = String(this.scoreState.totalScore);
    }
    if (this.hudHighScore) {
      this.hudHighScore.textContent = String(this.scoreState.highScore);
    }
    if (this.hudCleared) {
      this.hudCleared.textContent = `${this.scoreState.clearedLevels.size}/${LEVELS.length}`;
    }

    const level = getActiveLevel(this.levelState);
    const totalDests = level.destinations.length;
    const completedDests = this.levelState.completed
      ? totalDests
      : this.levelState.destinationIndex;
    if (this.hudProgressText) {
      this.hudProgressText.textContent = `${completedDests}/${totalDests}`;
    }
    if (this.hudProgressFill) {
      this.hudProgressFill.style.width = `${Math.round((completedDests / totalDests) * 100)}%`;
    }
    const currentDest = getCurrentDestination(this.levelState);
    if (this.levelBadge) this.levelBadge.textContent = level.badge;
    if (this.levelTip) this.levelTip.textContent = level.tip;
    if (this.hudLevelSubtitle) {
      const stepInfo =
        level.destinations.length > 1
          ? ` (${this.levelState.destinationIndex + 1}/${level.destinations.length}: ${currentDest.name})`
          : ` (Goal: ${currentDest.name})`;
      this.hudLevelSubtitle.textContent = `${level.badge} — ${level.title}${stepInfo}`;
    }
    this.level1Btn?.classList.toggle("is-active", this.levelState.levelIndex === 0);
    this.level2Btn?.classList.toggle("is-active", this.levelState.levelIndex === 1);
    this.level3Btn?.classList.toggle("is-active", this.levelState.levelIndex === 2);
    this.level4Btn?.classList.toggle("is-active", this.levelState.levelIndex === 3);
    this.level5Btn?.classList.toggle("is-active", this.levelState.levelIndex === 4);
    if (this.levelNextBtn) {
      const nextNum = ((this.levelState.levelIndex + 1) % LEVELS.length) + 1;
      this.levelNextBtn.textContent =
        nextNum === 1 ? "Back to Level 01" : `Next: Level 0${nextNum}`;
    }
    this.speedBtns.forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.speed) === this.shuttle.baseSpeed);
    });
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.sound?.startMusic();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  stop() {
    this.isRunning = false;
    this.sound?.stopMusic();
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.canvas.style.cursor = "default";
    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleKeyDown);
    this.canvas.removeEventListener("mousemove", this.handlePointerMove);
    this.canvas.removeEventListener("click", this.handlePointerClick);
    this.pauseBtn?.removeEventListener("click", this.handlePauseClick);
    this.reverseBtn?.removeEventListener("click", this.handleReverseClick);
    this.fieldsBtn?.removeEventListener("click", this.handleFieldsClick);
    this.splitBtn?.removeEventListener("click", this.handleSplitClick);
    this.polarityBtn?.removeEventListener("click", this.handlePolarityClick);
    this.switchJ1Btn?.removeEventListener("click", this.handleSwitchJ1Click);
    this.switchJ2Btn?.removeEventListener("click", this.handleSwitchJ2Click);
    this.audioBtn?.removeEventListener("click", this.handleAudioClick);
    this.resetLevelBtn?.removeEventListener("click", this.handleResetLevelClick);
    this.level1Btn?.removeEventListener("click", this.handleLevel1Click);
    this.level2Btn?.removeEventListener("click", this.handleLevel2Click);
    this.level3Btn?.removeEventListener("click", this.handleLevel3Click);
    this.level4Btn?.removeEventListener("click", this.handleLevel4Click);
    this.level5Btn?.removeEventListener("click", this.handleLevel5Click);
    this.levelReplayBtn?.removeEventListener("click", this.handleResetLevelClick);
    this.levelNextBtn?.removeEventListener("click", this.handleLevelNextClick);
    this.levelMenuBtn?.removeEventListener("click", this.handleLevelMenuClick);
    this.collisionRestartBtn?.removeEventListener("click", this.handleResetLevelClick);
    this.collisionMenuBtn?.removeEventListener("click", this.handleLevelMenuClick);
    this.handleSpeedClicks.forEach(({ btn, handler }) => btn.removeEventListener("click", handler));
  }

  loop(now) {
    if (!this.isRunning) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.update(dt);
    this.render();
    this.animationFrameId = requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    this.pulsePhase += dt * 2;
    const prevDir = this.shuttle.direction;
    const prevField = this.activeFieldInfo?.field?.id ?? null;
    const prevDestIdx = this.levelState.destinationIndex;

    this.activeFieldInfo = applyMagneticInfluence(
      this.magneticFields,
      this.shuttle,
      this.network,
      dt
    );
    updateMagneticJunctions(this.network, this.shuttle, dt);
    updateSwitchingFeedback(this.switchState, this.network, dt);
    applyMagneticSplitting(this.getActiveSplitters(), this.shuttle, this.network, dt);
    this.shuttle.update(dt);
    updateObstacles(this.levelState.activeObstacles, this.obstacleState, this.shuttle, dt);

    const collision = checkCollisions(
      this.collisionState,
      this.shuttle,
      this.levelState.activeObstacles,
      [],
      dt
    );
    if (collision) {
      markRunCollision(this.scoreState);
      this.sound?.playCollision();
      if (this.collisionTitle) this.collisionTitle.textContent = collision.title;
      if (this.collisionMessage) this.collisionMessage.textContent = collision.message;
      this.collisionModal?.classList.remove("hidden");
      this.syncControlsUI();
    }

    const justCompleted = !this.collisionState.failed && updateActiveLevel(this.levelState, this.shuttle, dt);
    if (prevDestIdx !== this.levelState.destinationIndex && !this.levelState.completed) {
      const level = getActiveLevel(this.levelState);
      awardDelivery(this.scoreState, level, this.shuttle.position);
      this.sound?.playDelivery();
    }
    if (justCompleted) {
      const level = getActiveLevel(this.levelState);
      awardDelivery(this.scoreState, level, this.shuttle.position);
      this.sound?.playLevelComplete();
      const reward = awardPuzzleCompletion(
        this.scoreState,
        level,
        this.levelState.elapsed,
        this.shuttle.position
      );
      if (this.levelCompleteTitle) {
        this.levelCompleteTitle.textContent = `${level.badge} Complete!`;
      }
      if (this.levelCompleteSummary) {
        const lastDest = level.destinations[level.destinations.length - 1];
        this.levelCompleteSummary.textContent = `Delivered to ${lastDest.name} in ${this.levelState.elapsed.toFixed(1)}s (${reward.clearedCount}/${LEVELS.length} Levels Cleared).`;
      }
      if (this.rewardRank) this.rewardRank.textContent = `RANK ${reward.rank}`;
      if (this.rewardDelivery) this.rewardDelivery.textContent = `+${reward.deliveryScore}`;
      if (this.rewardCompletion) this.rewardCompletion.textContent = `+${reward.completionBonus}`;
      if (this.rewardSpeed) this.rewardSpeed.textContent = `+${reward.speedBonus}`;
      if (this.rewardClean) this.rewardClean.textContent = `+${reward.cleanBonus}`;
      if (this.rewardTotal) this.rewardTotal.textContent = `+${reward.totalEarned}`;
      this.levelCompleteModal?.classList.remove("hidden");
      this.syncControlsUI();
    }
    updateScorePopups(this.scoreState, dt);

    if (this.hudSpeed) {
      this.hudSpeed.textContent = String(Math.round(Math.abs(this.shuttle.currentSpeed)));
    }
    if (
      prevDir !== this.shuttle.direction ||
      prevField !== (this.activeFieldInfo?.field?.id ?? null) ||
      prevDestIdx !== this.levelState.destinationIndex
    ) {
      this.syncControlsUI();
    }
  }

  render() {
    const { ctx } = this;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const { scale, offsetX, offsetY } = this.viewTransform;

    ctx.fillStyle = GAME_CONFIG.colors.background;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    drawBackgroundElements(ctx, this.pulsePhase, this.showGrid);
    drawSurroundings(ctx, this.pulsePhase);
    if (this.showFields) {
      drawComponentPolarityLinks(ctx, STATIONS, this.magneticFields, this.pulsePhase);
      drawMagneticFields(
        ctx,
        this.magneticFields,
        this.shuttle,
        this.pulsePhase,
        this.hoveredFieldId
      );
    }
    drawTracks(ctx, this.network, this.pulsePhase);
    drawActiveRouteHighlight(ctx, this.network, this.pulsePhase);
    drawStations(ctx, this.pulsePhase);
    drawStationPolarityIndicators(ctx, STATIONS, this.pulsePhase, this.hoveredStationId);
    drawLevelDestination(ctx, this.levelState, this.pulsePhase);
    drawObstacles(ctx, this.levelState.activeObstacles, this.obstacleState, this.pulsePhase);
    drawInteractiveJunctions(
      ctx,
      this.network,
      this.shuttle,
      this.pulsePhase,
      this.hoveredJunctionId
    );
    drawSwitchLevers(ctx, this.switchState, this.network, this.hoveredSwitchId);
    drawMagneticSplitters(ctx, this.getActiveSplitters(), this.pulsePhase, this.hoveredSplitHit);
    this.shuttle.render(ctx);
    drawCollisionImpact(ctx, this.collisionState, this.pulsePhase);
    drawScorePopups(ctx, this.scoreState);

    ctx.restore();
  }
}
