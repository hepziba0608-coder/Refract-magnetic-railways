import { GAME_CONFIG } from "./config.js";
import {
  drawBackgroundElements,
  drawStations,
  drawSurroundings,
  drawTracks,
} from "./railway/environment.js";
import { WORLD_HEIGHT, WORLD_WIDTH } from "./railway/trackData.js";

export class Game {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.isRunning = false;
    this.animationFrameId = null;
    this.pulsePhase = 0;
    this.lastTime = 0;
    this.showGrid = options.showGrid ?? true;
    this.viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };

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
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const scale = Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT) * 0.94;
    this.viewTransform = {
      scale,
      offsetX: (width - WORLD_WIDTH * scale) / 2,
      offsetY: (height - WORLD_HEIGHT * scale) / 2,
    };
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
    window.removeEventListener("resize", this.handleResize);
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
    drawTracks(ctx, this.pulsePhase);
    drawStations(ctx, this.pulsePhase);

    ctx.restore();
  }
}
