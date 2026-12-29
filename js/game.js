import { GAME_CONFIG } from "./config.js";
import { CargoShuttle } from "./railway/cargo.js";
import {
  drawBackgroundElements,
  drawJunctions,
  drawStations,
  drawSurroundings,
  drawTracks,
} from "./railway/environment.js";
import {
  applyMagneticInfluence,
  createMagneticFields,
  cycleFieldPolarity,
  drawMagneticFields,
} from "./railway/magnetics.js";
import { WORLD_HEIGHT, WORLD_WIDTH, createTrackNetwork } from "./railway/trackData.js";

export class Game {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.isRunning = false;
    this.animationFrameId = null;
    this.pulsePhase = 0;
    this.lastTime = 0;
    this.showGrid = options.showGrid ?? true;
    this.showFields = true;

    this.network = createTrackNetwork();
    this.magneticFields = createMagneticFields();
    this.shuttle = new CargoShuttle(this.network, "top-straight", 175);
    this.hoveredJunctionId = null;
    this.hoveredFieldId = null;
    this.activeField = null;
    this.viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };

    this.hudDirection = document.getElementById("hud-direction");
    this.hudSpeed = document.getElementById("hud-speed");
    this.hudMagnet = document.getElementById("hud-magnet");
    this.pauseBtn = document.getElementById("ctrl-pause");
    this.reverseBtn = document.getElementById("ctrl-reverse");
    this.fieldsBtn = document.getElementById("ctrl-fields");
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
    this.handleSpeedClicks = this.speedBtns.map((btn) => {
      const handler = () => {
        const speed = Number(btn.dataset.speed);
        this.shuttle.setSpeed(speed);
        this.shuttle.setPaused(false);
        this.syncControlsUI();
      };
      return { btn, handler };
    });
  }

  setShowGrid(visible) {
    this.showGrid = Boolean(visible);
  }

  init() {
    this.resize();
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKeyDown);
    this.canvas.addEventListener("mousemove", this.handlePointerMove);
    this.canvas.addEventListener("click", this.handlePointerClick);
    this.pauseBtn?.addEventListener("click", this.handlePauseClick);
    this.reverseBtn?.addEventListener("click", this.handleReverseClick);
    this.fieldsBtn?.addEventListener("click", this.handleFieldsClick);
    this.handleSpeedClicks.forEach(({ btn, handler }) => btn.addEventListener("click", handler));
    this.syncControlsUI();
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

  findFieldAt(worldX, worldY) {
    return this.magneticFields.find((field) => {
      const badgeX = field.linkedJunctionId ? field.x - 44 : field.x + 36;
      const badgeY = field.linkedJunctionId ? field.y + 34 : field.y;
      return Math.abs(worldX - badgeX) <= 28 && Math.abs(worldY - badgeY) <= 16;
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
    const fieldHit = this.showFields ? this.findFieldAt(world.x, world.y) : null;
    const junctionHit = fieldHit ? null : this.findJunctionAt(world.x, world.y);

    this.hoveredFieldId = fieldHit ? fieldHit.id : null;
    this.hoveredJunctionId = junctionHit ? junctionHit.id : null;
    this.canvas.style.cursor = fieldHit || junctionHit ? "pointer" : "default";
  }

  onPointerClick(event) {
    const world = this.screenToWorld(event.clientX, event.clientY);
    const fieldHit = this.showFields ? this.findFieldAt(world.x, world.y) : null;
    if (fieldHit) {
      cycleFieldPolarity(fieldHit);
      return;
    }

    const junctionHit = this.findJunctionAt(world.x, world.y);
    if (junctionHit) {
      junctionHit.activeBranch = (junctionHit.activeBranch + 1) % junctionHit.branches.length;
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
    } else if (event.key === "j" || event.key === "J") {
      const j1 = this.network.byId.get("junction-north");
      if (j1) j1.activeBranch = (j1.activeBranch + 1) % j1.branches.length;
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
    if (this.hudDirection) {
      this.hudDirection.textContent = this.shuttle.direction >= 0 ? "FWD" : "REV";
    }
    if (this.hudMagnet) {
      this.hudMagnet.textContent = this.activeField
        ? `${this.activeField.label}:${this.activeField.polarity}`
        : "CLEAR";
    }
    this.speedBtns.forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.speed) === this.shuttle.baseSpeed);
    });
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  stop() {
    this.isRunning = false;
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
    const prevField = this.activeField?.id ?? null;

    this.activeField = applyMagneticInfluence(
      this.magneticFields,
      this.shuttle,
      this.network,
      dt
    );
    this.shuttle.update(dt);

    if (this.hudSpeed) {
      this.hudSpeed.textContent = String(Math.round(Math.abs(this.shuttle.currentSpeed)));
    }
    if (prevDir !== this.shuttle.direction || prevField !== (this.activeField?.id ?? null)) {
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
      drawMagneticFields(
        ctx,
        this.magneticFields,
        this.shuttle,
        this.pulsePhase,
        this.hoveredFieldId
      );
    }
    drawTracks(ctx, this.network, this.pulsePhase);
    drawStations(ctx, this.pulsePhase);
    drawJunctions(ctx, this.network, this.pulsePhase, this.hoveredJunctionId);
    this.shuttle.render(ctx);

    ctx.restore();
  }
}
