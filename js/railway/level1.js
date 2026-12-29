/**
 * Level 01: First Magnetic Transit
 * Beginner-friendly puzzle introducing basic cargo movement and magnetic direction routing.
 * Start: North Cargo Depot (top-straight).
 * Goal: Route cargo via Outer Loop into Prism Refinery (x: 960, y: 380).
 */

export const LEVEL_1_CONFIG = {
  id: 1,
  title: "LEVEL 01: FIRST MAGNETIC TRANSIT",
  objective: "Route cargo from North Depot to Prism Refinery",
  hint: "J-01 is repelling cargo onto Central Line. Click J-01 (or press J / P) to route Outer Loop!",
  startSegmentId: "top-straight",
  startT: 0.05,
  destination: {
    stationId: "east-refinery",
    name: "PRISM REFINERY",
    x: 960,
    y: 380,
    radius: 34,
  },
};

export function createLevel1State() {
  return {
    completed: false,
    elapsed: 0,
    pulse: 0,
  };
}

export function resetLevel1(levelState, network, switchState, shuttle) {
  levelState.completed = false;
  levelState.elapsed = 0;
  levelState.pulse = 0;

  switchState.overrides.clear();
  switchState.notifications.length = 0;

  const j1 = network.byId.get("junction-north");
  if (j1) {
    j1.polarity = "+";
    j1.activeBranch = 1; // Starts repelling (+ vs +) onto Central Line
  }

  const j2 = network.byId.get("junction-south");
  if (j2) {
    j2.polarity = "-";
    j2.activeBranch = 0;
  }

  shuttle.segmentId = LEVEL_1_CONFIG.startSegmentId;
  shuttle.t = LEVEL_1_CONFIG.startT;
  shuttle.direction = 1;
  shuttle.polarity = "+";
  shuttle.setSpeed(165);
  shuttle.setSpeedMultiplier(1);
  shuttle.currentSpeed = 0;
  shuttle.lastFieldId = null;
  shuttle.lastSplitterId = null;
  shuttle.lastJunctionId = null;
  shuttle.wakeParticles.length = 0;
  shuttle.setPaused(false);
  shuttle.syncPosition();
}

export function updateLevel1(levelState, shuttle, dt) {
  if (levelState.completed) {
    levelState.pulse = Math.max(0, levelState.pulse - dt * 1.4);
    return false;
  }

  levelState.elapsed += dt;
  const { x, y, radius } = LEVEL_1_CONFIG.destination;
  const dist = Math.hypot(shuttle.position.x - x, shuttle.position.y - y);

  if (dist <= radius) {
    levelState.completed = true;
    levelState.pulse = 1;
    shuttle.setPaused(true);
    return true;
  }

  return false;
}

export function drawLevel1Destination(ctx, levelState, pulsePhase) {
  const { x, y, radius } = LEVEL_1_CONFIG.destination;
  const color = levelState.completed ? "#34d399" : "#facc15";

  ctx.save();

  // Pulsing target ring on the East track beside Prism Refinery
  const ringR = radius + Math.sin(pulsePhase * 2.2) * 4;
  ctx.strokeStyle = color;
  ctx.globalAlpha = levelState.completed ? 0.9 : 0.65;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(x, y, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Completion shockwave
  if (levelState.pulse > 0) {
    ctx.globalAlpha = levelState.pulse * 0.8;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius + (1 - levelState.pulse) * 55, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;

  // Floating GOAL badge
  ctx.fillStyle = "rgba(7, 11, 20, 0.92)";
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 62, y - 58, 124, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = "700 10px 'JetBrains Mono', Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(levelState.completed ? "DELIVERED ✓" : "GOAL: DESTINATION", x, y - 47);

  ctx.restore();
}
