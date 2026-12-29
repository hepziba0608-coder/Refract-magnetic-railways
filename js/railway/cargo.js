import { evaluateSegment, getAdjacentSegmentId, getSegmentLength } from "./trackData.js";

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(from, to, factor) {
  const diff = normalizeAngle(to - from);
  return normalizeAngle(from + diff * factor);
}

/**
 * Magnetic cargo shuttle with smooth acceleration, bidirectional movement,
 * tangent-aligned orientation, levitation hover, and speed-reactive wake particles.
 */
export class CargoShuttle {
  constructor(network, startSegmentId = "top-straight", baseSpeed = 175) {
    this.network = network;
    this.segmentId = startSegmentId;
    this.t = 0.15;
    this.baseSpeed = baseSpeed;
    this.speedMultiplier = 1;
    this.currentSpeed = 0; // signed speed along track
    this.direction = 1; // 1 = forward, -1 = reverse
    this.isPaused = false;
    this.polarity = "+";
    this.animPhase = 0;
    this.lastFieldId = null;
    this.lastSplitterId = null;
    this.lastJunctionId = null;
    this.wakeParticles = [];
    this.trailPoints = [];
    this.wakeTimer = 0;

    this.position = { x: 0, y: 0, angle: 0 };
    this.syncPosition();
    this.visualAngle = this.position.angle;
  }

  setPaused(paused) {
    this.isPaused = Boolean(paused);
  }

  togglePause() {
    this.isPaused = !this.isPaused;
    return this.isPaused;
  }

  setDirection(dir) {
    this.direction = dir >= 0 ? 1 : -1;
  }

  reverseDirection() {
    this.direction = -this.direction;
    return this.direction;
  }

  setSpeed(speed) {
    this.baseSpeed = Math.max(40, Math.min(340, speed));
  }

  setSpeedMultiplier(multiplier) {
    this.speedMultiplier = Math.max(0.35, Math.min(1.25, multiplier));
  }

  togglePolarity() {
    this.polarity = this.polarity === "+" ? "-" : "+";
    return this.polarity;
  }

  syncPosition() {
    const seg = this.network.byId.get(this.segmentId);
    if (!seg) return;
    this.position = evaluateSegment(seg, this.t);
  }

  update(dt) {
    this.animPhase += dt * 6;

    const targetVelocity = this.isPaused
      ? 0
      : this.baseSpeed * this.speedMultiplier * this.direction;
    const accelRate = this.isPaused ? 5.5 : 4.2;
    this.currentSpeed += (targetVelocity - this.currentSpeed) * Math.min(1, dt * accelRate);

    if (Math.abs(this.currentSpeed) > 0.5) {
      const moveDir = this.currentSpeed >= 0 ? 1 : -1;
      let remaining = Math.abs(this.currentSpeed) * dt;
      let safety = 0;

      while (remaining > 0 && safety < 10) {
        safety += 1;
        const seg = this.network.byId.get(this.segmentId);
        if (!seg) break;

        if (seg.type === "junction") {
          this.segmentId = getAdjacentSegmentId(seg, moveDir);
          this.t = moveDir > 0 ? 0 : 1;
          continue;
        }

        const segLength = Math.max(1, getSegmentLength(seg));
        const distLeft = moveDir > 0 ? (1 - this.t) * segLength : this.t * segLength;

        if (remaining < distLeft) {
          this.t += (remaining / segLength) * moveDir;
          remaining = 0;
        } else {
          remaining -= distLeft;
          this.segmentId = getAdjacentSegmentId(seg, moveDir);
          this.t = moveDir > 0 ? 0 : 1;
        }
      }
    }

    this.syncPosition();

    // Smoothly orient shuttle toward active travel direction
    const travelHeading =
      this.direction >= 0 ? this.position.angle : normalizeAngle(this.position.angle + Math.PI);
    this.visualAngle = lerpAngle(this.visualAngle, travelHeading, Math.min(1, dt * 12));

    if (!this.isPaused && Math.abs(this.currentSpeed) > 25) {
      this.trailPoints.unshift({
        x: this.position.x,
        y: this.position.y,
        angle: this.visualAngle,
      });
      if (this.trailPoints.length > 7) this.trailPoints.pop();
    } else if (this.trailPoints.length > 0) {
      this.trailPoints.pop();
    }

    this.updateWakeParticles(dt);
  }

  updateWakeParticles(dt) {
    const speedRatio = Math.min(1, Math.abs(this.currentSpeed) / 220);

    if (!this.isPaused && speedRatio > 0.12) {
      this.wakeTimer += dt * (8 + speedRatio * 18);
      while (this.wakeTimer >= 1) {
        this.wakeTimer -= 1;
        const backX = this.position.x - Math.cos(this.visualAngle) * 20;
        const backY = this.position.y - Math.sin(this.visualAngle) * 20;
        this.wakeParticles.push({
          x: backX + (Math.random() - 0.5) * 6,
          y: backY + (Math.random() - 0.5) * 6,
          vx: -Math.cos(this.visualAngle) * (18 + speedRatio * 35),
          vy: -Math.sin(this.visualAngle) * (18 + speedRatio * 35),
          life: 1,
          size: 2 + Math.random() * 2.2,
          color: this.direction >= 0 ? "#22d3ee" : "#f43f5e",
        });
      }
    }

    for (let i = this.wakeParticles.length - 1; i >= 0; i -= 1) {
      const p = this.wakeParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 2.6;
      if (p.life <= 0) {
        this.wakeParticles.splice(i, 1);
      }
    }
  }

  render(ctx) {
    const polarityColor = this.polarity === "+" ? "#22d3ee" : "#f43f5e";

    // Smooth speed afterimage trail
    this.trailPoints.forEach((pt, idx) => {
      const alpha = ((this.trailPoints.length - idx) / this.trailPoints.length) * 0.18;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.angle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = polarityColor;
      ctx.beginPath();
      ctx.roundRect(-18, -8, 36, 16, 5);
      ctx.fill();
      ctx.restore();
    });

    // Render wake particles behind shuttle
    this.wakeParticles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life * 0.75);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    const speedRatio = Math.min(1, Math.abs(this.currentSpeed) / 220);
    const hoverOffset = Math.sin(this.animPhase) * (1.2 + speedRatio * 0.8);
    const perpX = -Math.sin(this.visualAngle) * hoverOffset;
    const perpY = Math.cos(this.visualAngle) * hoverOffset;

    ctx.save();
    ctx.translate(this.position.x + perpX, this.position.y + perpY);
    ctx.rotate(this.visualAngle);

    // Forward headlamp cone
    if (!this.isPaused || speedRatio > 0.05) {
      const beam = ctx.createLinearGradient(16, 0, 62, 0);
      beam.addColorStop(0, "rgba(248, 250, 252, 0.35)");
      beam.addColorStop(1, "rgba(34, 211, 238, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(16, -4);
      ctx.lineTo(62, -16);
      ctx.lineTo(62, 16);
      ctx.lineTo(16, 4);
      ctx.closePath();
      ctx.fill();
    }

    const polarityColor = this.polarity === "+" ? "#22d3ee" : "#f43f5e";

    // Magnetic underglow
    ctx.shadowColor = polarityColor;
    ctx.shadowBlur = 14 + speedRatio * 8;

    // Cargo carriage body
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = polarityColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-20, -10, 40, 20, 6);
    ctx.fill();
    ctx.stroke();

    // Pulsing cargo core cell with polarity sign
    ctx.shadowBlur = 0;
    const corePulse = 0.78 + Math.sin(this.animPhase * 1.4) * 0.2;
    ctx.fillStyle = polarityColor;
    ctx.globalAlpha = corePulse;
    ctx.fillRect(-10, -6, 18, 12);
    ctx.globalAlpha = 1;

    ctx.fillStyle = "#070b14";
    ctx.font = "800 11px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(this.polarity, -1, 0.5);

    // Thruster flare at rear
    if (speedRatio > 0.1) {
      ctx.fillStyle = this.direction >= 0 ? "#22d3ee" : "#f43f5e";
      ctx.beginPath();
      ctx.arc(-21, 0, 3 + speedRatio * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Front directional lamp
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(14, -3.5, 4, 7);

    ctx.restore();
  }
}
