import { GAME_CONFIG } from "./config.js";
import { CargoShuttle } from "./railway/cargo.js";
import {
  drawBackgroundElements,
  drawJunctions,
  drawStations,
  drawSurroundings,
  drawTracks,
} from "./railway/environment.js";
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

    this.network = createTrackNetwork();
    this.shuttle = new CargoShuttle(this.network, "top-straight", 165);
    this.hoveredJunctionId = null;
    this.viewTransform = { scale: 1, offsetX: 0, offsetY: 0 };

    this.handleResize = this.resize.bind(this);
    this.handlePointerMove = this.onPointerMove.bind(this);
    this.handlePointerClick = this.onPointerClick.bind(this);
  }

  setShowGrid(visible) {
    this.showGrid = Boolean(visible);
  }

  init() {
    this.resize();
    window.addEventListener("resize", this.handleResize);
    this.canvas.addEventListener("mousemove", this.handlePointerMove);
    this.canvas.addEventListener("click", this.handlePointerClick);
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

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const { scale, offsetX, offsetY } = this.viewTransform;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  findJunctionAt(worldX, worldY) {
    return this.network.segments.find((seg) => {
      if (seg.type !== "junction") return false;
      return Math.hypot(worldX - seg.p0.x, worldY - seg.p0.y) <= 28;
    });
  }

  onPointerMove(event) {
    const world = this.screenToWorld(event.clientX, event.clientY);
    const hit = this.findJunctionAt(world.x, world.y);
    this.hoveredJunctionId = hit ? hit.id : null;
    this.canvas.style.cursor = hit ? "pointer" : "default";
  }

  onPointerClick(event) {
    const world = this.screenToWorld(event.clientX, event.clientY);
    const hit = this.findJunctionAt(world.x, world.y);
    if (hit) {
      hit.activeBranch = (hit.activeBranch + 1) % hit.branches.length;
    }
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
    this.canvas.removeEventListener("mousemove", this.handlePointerMove);
    this.canvas.removeEventListener("click", this.handlePointerClick);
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
    this.shuttle.update(dt);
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
    drawTracks(ctx, this.network, this.pulsePhase);
    drawStations(ctx, this.pulsePhase);
    drawJunctions(ctx, this.network, this.pulsePhase, this.hoveredJunctionId);
    this.shuttle.render(ctx);

    ctx.restore();
  }
}
