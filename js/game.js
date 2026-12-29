import { GAME_CONFIG } from "./config.js";

export class Game {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.isRunning = false;
    this.animationFrameId = null;
    this.pulsePhase = 0;
    this.showGrid = options.showGrid ?? true;

    this.handleResize = this.resize.bind(this);
  }

  setShowGrid(visible) {
    this.showGrid = Boolean(visible);
  }

  init() {
    this.resize();
    window.addEventListener("resize", this.handleResize);
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.loop();
  }

  stop() {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    window.removeEventListener("resize", this.handleResize);
  }

  loop() {
    if (!this.isRunning) return;
    this.update();
    this.render();
    this.animationFrameId = requestAnimationFrame(() => this.loop());
  }

  update() {
    this.pulsePhase += 0.025;
  }

  render() {
    const { ctx } = this;
    const width = window.innerWidth;
    const height = window.innerHeight;

    ctx.fillStyle = GAME_CONFIG.colors.background;
    ctx.fillRect(0, 0, width, height);

    if (this.showGrid) {
      const step = GAME_CONFIG.gridSize;
      ctx.strokeStyle = GAME_CONFIG.colors.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y <= height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
    }

    const cx = width / 2;
    const cy = height / 2;
    const radius = 36 + Math.sin(this.pulsePhase) * 4;

    ctx.save();
    ctx.strokeStyle = GAME_CONFIG.colors.cyan;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = GAME_CONFIG.colors.textMuted;
    ctx.font = "13px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText("TRACK GRID INITIALIZED — READY FOR PHASE 03", cx, cy + radius + 32);
    ctx.restore();
  }
}
