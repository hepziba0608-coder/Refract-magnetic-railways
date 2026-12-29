/**
 * Collision Detection System
 * Detects collisions for cargo units against railway boundaries, track obstacles,
 * polarity-gate mismatches, and other cargo units, with visual impact feedback.
 */

export const RAILWAY_BOUNDS = {
  minX: 54,
  maxX: 1146,
  minY: 54,
  maxY: 706,
};

export function createCollisionState() {
  return {
    failed: false,
    title: "",
    message: "",
    impactPoint: null,
    pulse: 0,
  };
}

export function resetCollisionState(collisionState) {
  collisionState.failed = false;
  collisionState.title = "";
  collisionState.message = "";
  collisionState.impactPoint = null;
  collisionState.pulse = 0;
}

export function triggerCollision(collisionState, shuttle, title, message, impactPoint) {
  collisionState.failed = true;
  collisionState.title = title;
  collisionState.message = message;
  collisionState.impactPoint = impactPoint || { x: shuttle.position.x, y: shuttle.position.y };
  collisionState.pulse = 1;
  shuttle.setPaused(true);
  shuttle.currentSpeed = 0;
}

export function checkCollisions(collisionState, shuttle, obstacles, otherShuttles = [], dt = 0) {
  if (collisionState.failed) {
    collisionState.pulse = Math.max(0, collisionState.pulse - dt * 1.2);
    return null;
  }

  const { x, y } = shuttle.position;

  // 1. Railway sector boundary collision
  if (
    x < RAILWAY_BOUNDS.minX ||
    x > RAILWAY_BOUNDS.maxX ||
    y < RAILWAY_BOUNDS.minY ||
    y > RAILWAY_BOUNDS.maxY
  ) {
    triggerCollision(
      collisionState,
      shuttle,
      "Railway Boundary Breach",
      "Cargo exceeded the magnetic railway sector perimeter and derailed.",
      { x, y }
    );
    return collisionState;
  }

  // 2. Track obstacle & polarity-gate collision
  for (const obs of obstacles) {
    const dist = Math.hypot(x - obs.x, y - obs.y);
    if (dist <= obs.radius + 10) {
      if (obs.type === "barrier") {
        triggerCollision(
          collisionState,
          shuttle,
          "Overload Barrier Impact",
          "Cargo collided with an active Overload Block. Switch junctions to route around it.",
          { x: obs.x, y: obs.y }
        );
        return collisionState;
      }

      if (obs.type === "polarity-gate" && shuttle.polarity !== obs.requiredPolarity) {
        triggerCollision(
          collisionState,
          shuttle,
          "Polarity Gate Collision",
          `Gate requires (${obs.requiredPolarity}) cargo polarity. Flip polarity (P) before entering.`,
          { x: obs.x, y: obs.y }
        );
        return collisionState;
      }
    }
  }

  // 3. Cargo-to-cargo collision
  for (const other of otherShuttles) {
    if (!other || other === shuttle) continue;
    const dist = Math.hypot(x - other.position.x, y - other.position.y);
    if (dist <= 30) {
      triggerCollision(
        collisionState,
        shuttle,
        "Cargo Unit Collision",
        "Two magnetic cargo shuttles collided on the same railway segment.",
        { x: (x + other.position.x) / 2, y: (y + other.position.y) / 2 }
      );
      return collisionState;
    }
  }

  return null;
}

export function drawCollisionImpact(ctx, collisionState, pulsePhase) {
  if (!collisionState.failed || !collisionState.impactPoint) return;

  const { x, y } = collisionState.impactPoint;
  const ringRadius = 26 + Math.sin(pulsePhase * 4) * 5;

  ctx.save();

  ctx.strokeStyle = "#f43f5e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
  ctx.stroke();

  if (collisionState.pulse > 0) {
    ctx.globalAlpha = collisionState.pulse * 0.85;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 24 + (1 - collisionState.pulse) * 65, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = "rgba(7, 11, 20, 0.94)";
  ctx.strokeStyle = "#f43f5e";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - 66, y - 54, 132, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fb7185";
  ctx.font = "800 10px 'JetBrains Mono', Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("COLLISION DETECTED!", x, y - 43);

  ctx.restore();
}
