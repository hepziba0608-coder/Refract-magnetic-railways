/**
 * Level Definitions & Progression Manager
 * Level 01: First Magnetic Transit (Beginner puzzle)
 * Level 02: Polarity Cascade (Multi-junction + magnetic coil interaction puzzle)
 * Level 03: Prism Nexus (Multiple magnetic splitting points & multi-destination route challenge)
 */

export const LEVELS = [
  {
    id: 1,
    badge: "LEVEL 01",
    title: "First Magnetic Transit",
    tip: "Switch J-01 to Outer Loop (Click J-01 or Press J / P)",
    activeSplitterCount: 0,
    startSegmentId: "top-straight",
    startT: 0.05,
    destinations: [
      {
        name: "PRISM REFINERY",
        x: 960,
        y: 380,
        radius: 34,
      },
    ],
    setup({ network, magneticFields, splitters }) {
      const j1 = network.byId.get("junction-north");
      const j2 = network.byId.get("junction-south");
      const j3 = network.byId.get("junction-west");
      if (j1) j1.polarity = "+";
      if (j2) j2.polarity = "-";
      if (j3) j3.polarity = "-";

      const m3 = magneticFields.find((f) => f.label === "M-03");
      if (m3) m3.polarity = "-";

      if (splitters[0]) splitters[0].selectedIndex = 1; // Central initially
    },
  },
  {
    id: 2,
    badge: "LEVEL 02",
    title: "Polarity Cascade",
    tip: "Set M-03 to (-) to pass South Terminal, then switch J-03 to (+) Relay Bay!",
    activeSplitterCount: 0,
    startSegmentId: "top-straight",
    startT: 0.05,
    destinations: [
      {
        name: "CENTRAL RELAY BAY",
        x: 340,
        y: 380,
        radius: 32,
      },
    ],
    setup({ network, magneticFields, splitters }) {
      const j1 = network.byId.get("junction-north");
      const j2 = network.byId.get("junction-south");
      const j3 = network.byId.get("junction-west");
      if (j1) j1.polarity = "+";
      if (j2) j2.polarity = "-";
      if (j3) j3.polarity = "-";

      const m3 = magneticFields.find((f) => f.label === "M-03");
      if (m3) m3.polarity = "+";

      if (splitters[0]) splitters[0].selectedIndex = 1;
    },
  },
  {
    id: 3,
    badge: "LEVEL 03",
    title: "Prism Nexus",
    tip: "Select split rays: PRISM-01 -> Outer, PRISM-02 -> South Line, PRISM-03 -> Relay Bay!",
    activeSplitterCount: 3,
    startSegmentId: "top-straight",
    startT: 0.05,
    destinations: [
      {
        name: "PRISM REFINERY",
        x: 960,
        y: 380,
        radius: 34,
      },
      {
        name: "CENTRAL RELAY BAY",
        x: 340,
        y: 380,
        radius: 32,
      },
    ],
    setup({ network, magneticFields, splitters }) {
      const j1 = network.byId.get("junction-north");
      const j2 = network.byId.get("junction-south");
      const j3 = network.byId.get("junction-west");
      if (j1) j1.polarity = "+";
      if (j2) j2.polarity = "-";
      if (j3) j3.polarity = "-";

      const m2 = magneticFields.find((f) => f.label === "M-02");
      const m3 = magneticFields.find((f) => f.label === "M-03");
      if (m2) m2.polarity = "-"; // Attracts + cargo cleanly through Refinery
      if (m3) m3.polarity = "-"; // Attracts + cargo past South Terminal

      // Start all 3 splitters on challenging/wrong branches so player must choose suitable routes
      if (splitters[0]) splitters[0].selectedIndex = 1; // Central (skips Prism Refinery)
      if (splitters[1]) splitters[1].selectedIndex = 2; // East Rev (bounces back)
      if (splitters[2]) splitters[2].selectedIndex = 0; // West Main (skips Relay Bay)
    },
  },
  {
    id: 4,
    badge: "LEVEL 04",
    title: "Hyperbolic Nexus",
    tip: "Avoid Overload Block! Route J-01 -> Central, flip Polarity (-), take J-04 Cross-Bridge -> Relay & South!",
    activeSplitterCount: 0,
    startSegmentId: "top-straight",
    startT: 0.05,
    obstacles: [
      {
        id: "obs-outer-block",
        type: "barrier",
        x: 780,
        y: 180,
        radius: 26,
        cooldown: 0,
      },
      {
        id: "obs-bridge-gate",
        type: "polarity-gate",
        requiredPolarity: "-",
        x: 545,
        y: 380,
        radius: 26,
        cooldown: 0,
      },
    ],
    destinations: [
      {
        name: "CROSS-BRIDGE HUB",
        x: 410,
        y: 380,
        radius: 32,
      },
      {
        name: "SOUTH TERMINAL",
        x: 580,
        y: 580,
        radius: 34,
      },
    ],
    setup({ network, magneticFields, splitters }) {
      const j1 = network.byId.get("junction-north");
      const j2 = network.byId.get("junction-south");
      const j3 = network.byId.get("junction-west");
      const j4 = network.byId.get("junction-center");
      if (j1) j1.polarity = "+"; // Central Line
      if (j2) j2.polarity = "-";
      if (j3) j3.polarity = "-";
      if (j4) j4.polarity = "-"; // Initially Central Vert; switch to + (or use lever) for Cross-Bridge

      const m2 = magneticFields.find((f) => f.label === "M-02");
      const m3 = magneticFields.find((f) => f.label === "M-03");
      if (m2) m2.polarity = "-";
      if (m3) m3.polarity = "+"; // Matches (-) cargo cleanly

      if (splitters[0]) splitters[0].selectedIndex = 1;
    },
  },
  {
    id: 5,
    badge: "LEVEL 05",
    title: "Grand Refractive Convergence",
    tip: "Final Challenge: PRISM-01->Outer (+), PRISM-02->South, PRISM-03->Relay, then flip (-) & J-04->Cross-Bridge!",
    activeSplitterCount: 3,
    startSegmentId: "top-straight",
    startT: 0.05,
    obstacles: [
      {
        id: "obs-l5-east-gate",
        type: "polarity-gate",
        requiredPolarity: "+",
        x: 960,
        y: 300,
        radius: 26,
        cooldown: 0,
      },
      {
        id: "obs-l5-west-block",
        type: "barrier",
        x: 180,
        y: 330,
        radius: 26,
        cooldown: 0,
      },
      {
        id: "obs-l5-bridge-gate",
        type: "polarity-gate",
        requiredPolarity: "-",
        x: 545,
        y: 380,
        radius: 26,
        cooldown: 0,
      },
    ],
    destinations: [
      {
        name: "PRISM REFINERY",
        x: 960,
        y: 380,
        radius: 34,
      },
      {
        name: "CENTRAL RELAY BAY",
        x: 340,
        y: 380,
        radius: 32,
      },
      {
        name: "CROSS-BRIDGE HUB",
        x: 460,
        y: 380,
        radius: 30,
      },
    ],
    setup({ network, magneticFields, splitters }) {
      const j1 = network.byId.get("junction-north");
      const j2 = network.byId.get("junction-south");
      const j3 = network.byId.get("junction-west");
      const j4 = network.byId.get("junction-center");
      if (j1) j1.polarity = "+";
      if (j2) j2.polarity = "-";
      if (j3) j3.polarity = "-";
      if (j4) j4.polarity = "-";

      const m2 = magneticFields.find((f) => f.label === "M-02");
      const m3 = magneticFields.find((f) => f.label === "M-03");
      if (m2) m2.polarity = "-";
      if (m3) m3.polarity = "-";

      if (splitters[0]) splitters[0].selectedIndex = 1; // Central (wrong for step 1)
      if (splitters[1]) splitters[1].selectedIndex = 2; // East Rev (wrong for step 2)
      if (splitters[2]) splitters[2].selectedIndex = 0; // West Main (hits barrier)
    },
  },
];

export function createLevelManagerState() {
  return {
    levelIndex: 0,
    destinationIndex: 0,
    completed: false,
    elapsed: 0,
    pulse: 0,
    activeObstacles: [],
  };
}

export function getActiveLevel(managerState) {
  return LEVELS[managerState.levelIndex] || LEVELS[0];
}

export function getCurrentDestination(managerState) {
  const level = getActiveLevel(managerState);
  return level.destinations[managerState.destinationIndex] || level.destinations[0];
}

export function resetActiveLevel(
  managerState,
  network,
  magneticFields,
  splitters,
  switchState,
  shuttle
) {
  const level = getActiveLevel(managerState);
  managerState.destinationIndex = 0;
  managerState.completed = false;
  managerState.elapsed = 0;
  managerState.pulse = 0;

  switchState.overrides.clear();
  switchState.notifications.length = 0;

  managerState.activeObstacles = (level.obstacles || []).map((o) => ({ ...o, cooldown: 0 }));

  level.setup({ network, magneticFields, splitters });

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
  const target = getCurrentDestination(managerState);
  managerState.elapsed += dt;

  const dist = Math.hypot(shuttle.position.x - target.x, shuttle.position.y - target.y);
  if (dist <= target.radius) {
    managerState.pulse = 1;
    if (managerState.destinationIndex + 1 < level.destinations.length) {
      managerState.destinationIndex += 1;
      return false;
    }

    managerState.completed = true;
    shuttle.setPaused(true);
    return true;
  }

  if (managerState.pulse > 0) {
    managerState.pulse = Math.max(0, managerState.pulse - dt * 1.6);
  }

  return false;
}

export function drawLevelDestination(ctx, managerState, pulsePhase) {
  const level = getActiveLevel(managerState);

  level.destinations.forEach((dest, idx) => {
    const isReached = managerState.completed || idx < managerState.destinationIndex;
    const isCurrent = !managerState.completed && idx === managerState.destinationIndex;
    const color = isReached ? "#34d399" : isCurrent ? "#facc15" : "#64748b";

    ctx.save();

    const ringR = dest.radius + (isCurrent ? Math.sin(pulsePhase * 2.2) * 4 : 0);
    ctx.strokeStyle = color;
    ctx.globalAlpha = isReached ? 0.85 : isCurrent ? 0.72 : 0.35;
    ctx.lineWidth = isCurrent ? 2.4 : 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(dest.x, dest.y, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (isCurrent && managerState.pulse > 0) {
      ctx.globalAlpha = managerState.pulse * 0.8;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(dest.x, dest.y, dest.radius + (1 - managerState.pulse) * 55, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(7, 11, 20, 0.92)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(dest.x - 80, dest.y - 58, 160, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "700 9.5px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const prefix = level.destinations.length > 1 ? `${idx + 1}/${level.destinations.length}: ` : "GOAL: ";
    ctx.fillText(isReached ? `${dest.name} ✓` : `${prefix}${dest.name}`, dest.x, dest.y - 47);

    ctx.restore();
  });
}
