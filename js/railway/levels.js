/**
 * Level Definitions & Progression Manager
 * Level 01: First Magnetic Transit (Beginner puzzle)
 * Level 02: Polarity Cascade (Multi-junction + magnetic coil interaction puzzle)
 */

export const LEVELS = [
  {
    id: 1,
    badge: "LEVEL 01",
    title: "First Magnetic Transit",
    tip: "Switch J-01 to Outer Loop (Click J-01 or Press J / P)",
    startSegmentId: "top-straight",
    startT: 0.05,
    destination: {
      name: "PRISM REFINERY",
      x: 960,
      y: 380,
      radius: 34,
    },
    setup({ network, magneticFields }) {
      const j1 = network.byId.get("junction-north");
      const j2 = network.byId.get("junction-south");
      const j3 = network.byId.get("junction-west");
      if (j1) j1.polarity = "+";
      if (j2) j2.polarity = "-";
      if (j3) j3.polarity = "-";

      const m3 = magneticFields.find((f) => f.label === "M-03");
      if (m3) m3.polarity = "-"; // Attractive for + cargo
    },
  },
  {
    id: 2,
    badge: "LEVEL 02",
    title: "Polarity Cascade",
    tip: "Set M-03 to (-) to pass South Terminal, then switch J-03 to (+) Relay Bay!",
    startSegmentId: "top-straight",
    startT: 0.05,
    destination: {
      name: "CENTRAL RELAY BAY",
      x: 340,
      y: 380,
      radius: 32,
    },
    setup({ network, magneticFields }) {
      const j1 = network.byId.get("junction-north");
      const j2 = network.byId.get("junction-south");
      const j3 = network.byId.get("junction-west");
      if (j1) j1.polarity = "+"; // Repels + cargo onto Central Line
      if (j2) j2.polarity = "-";
      if (j3) j3.polarity = "-"; // Initially attracts + cargo onto West Main (must switch to +!)

      const m3 = magneticFields.find((f) => f.label === "M-03");
      if (m3) m3.polarity = "+"; // Initially repels + cargo (must switch to -!)
    },
  },
];

export function createLevelManagerState() {
  return {
    levelIndex: 0,
    completed: false,
    elapsed: 0,
    pulse: 0,
  };
}

export function getActiveLevel(managerState) {
  return LEVELS[managerState.levelIndex] || LEVELS[0];
}

export function resetActiveLevel(managerState, network, magneticFields, switchState, shuttle) {
  const level = getActiveLevel(managerState);
  managerState.completed = false;
  managerState.elapsed = 0;
  managerState.pulse = 0;

  switchState.overrides.clear();
  switchState.notifications.length = 0;

  level.setup({ network, magneticFields });

  shuttle.segmentId = level.startSegmentId;
  shuttle.t = level.startT;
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

export function updateActiveLevel(managerState, shuttle, dt) {
  if (managerState.completed) {
    managerState.pulse = Math.max(0, managerState.pulse - dt * 1.4);
    return false;
  }

  const level = getActiveLevel(managerState);
  managerState.elapsed += dt;
  const { x, y, radius } = level.destination;
  const dist = Math.hypot(shuttle.position.x - x, shuttle.position.y - y);

  if (dist <= radius) {
    managerState.completed = true;
    managerState.pulse = 1;
    shuttle.setPaused(true);
    return true;
  }

  return false;
}

export function drawLevelDestination(ctx, managerState, pulsePhase) {
  const level = getActiveLevel(managerState);
  const { x, y, radius, name } = level.destination;
  const color = managerState.completed ? "#34d399" : "#facc15";

  ctx.save();

  const ringR = radius + Math.sin(pulsePhase * 2.2) * 4;
  ctx.strokeStyle = color;
  ctx.globalAlpha = managerState.completed ? 0.9 : 0.65;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(x, y, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (managerState.pulse > 0) {
    ctx.globalAlpha = managerState.pulse * 0.8;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius + (1 - managerState.pulse) * 55, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(7, 11, 20, 0.92)";
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 74, y - 58, 148, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = "700 10px 'JetBrains Mono', Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(managerState.completed ? "DELIVERED ✓" : `GOAL: ${name}`, x, y - 47);

  ctx.restore();
}
