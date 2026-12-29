/**
 * Railway Switching Controls & Visual Feedback
 * Provides interactive switch levers at junctions, route-change callout animations,
 * and full-branch rail highlighting so every route change is immediately clear.
 */

export function createSwitchState() {
  return {
    overrides: new Map(), // junctionId -> branchIndex | null
    leverAnim: new Map([
      ["junction-north", 0],
      ["junction-south", 1],
      ["junction-west", 0],
      ["junction-center", 0],
    ]),
    notifications: [], // { x, y, text, color, life }
  };
}

export function getSwitchLeverPosition(junction) {
  const offsetX = junction.p0.x > 645 ? 52 : -52;
  const offsetY = junction.p0.y > 400 ? -36 : 36;
  return {
    x: junction.p0.x + offsetX,
    y: junction.p0.y + offsetY,
  };
}

export function switchJunctionRoute(switchState, junction, network) {
  const current = junction.activeBranch ?? 0;
  const nextBranch = (current + 1) % junction.branches.length;
  junction.activeBranch = nextBranch;
  junction.pulse = 1;
  switchState.overrides.set(junction.id, nextBranch);

  const branch = junction.branches[nextBranch];
  const color = nextBranch === 0 ? "#22d3ee" : "#f43f5e";

  switchState.notifications.push({
    x: junction.p0.x,
    y: junction.p0.y + (junction.p0.y > 400 ? -34 : 34),
    text: `${junction.label} → ${branch.label.toUpperCase()}`,
    color,
    life: 1,
  });

  // Keep network reference valid if needed by callers
  if (network?.byId) {
    const seg = network.byId.get(junction.id);
    if (seg) seg.activeBranch = nextBranch;
  }

  return branch;
}

export function clearSwitchOverride(switchState, junctionId) {
  switchState.overrides.delete(junctionId);
}

export function updateSwitchingFeedback(switchState, network, dt) {
  network.segments.forEach((seg) => {
    if (seg.type !== "junction") return;
    if (switchState.overrides.has(seg.id)) {
      seg.activeBranch = switchState.overrides.get(seg.id);
    }
    const target = seg.activeBranch ?? 0;
    const prev = switchState.leverAnim.get(seg.id) ?? target;
    switchState.leverAnim.set(seg.id, prev + (target - prev) * Math.min(1, dt * 12));
  });

  for (let i = switchState.notifications.length - 1; i >= 0; i -= 1) {
    const note = switchState.notifications[i];
    note.y -= dt * 22;
    note.life -= dt * 0.72;
    if (note.life <= 0) {
      switchState.notifications.splice(i, 1);
    }
  }
}

export function drawActiveRouteHighlight(ctx, network, pulsePhase) {
  const j1 = network.byId.get("junction-north");
  if (!j1) return;

  const isOuter = j1.activeBranch === 0;
  const activeIds = isOuter
    ? ["top-east-straight", "curve-ne", "east-straight", "curve-se", "bottom-east-straight"]
    : [
        "bypass-curve-in",
        "bypass-vertical-upper",
        "bypass-vertical-lower",
        "bypass-curve-out",
      ];

  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = isOuter ? "rgba(34, 211, 238, 0.35)" : "rgba(244, 63, 94, 0.38)";
  ctx.lineWidth = 10 + Math.sin(pulsePhase * 2) * 2;

  ctx.beginPath();
  activeIds.forEach((id) => {
    const seg = network.byId.get(id);
    if (!seg) return;
    if (seg.type === "straight") {
      ctx.moveTo(seg.p0.x, seg.p0.y);
      ctx.lineTo(seg.p1.x, seg.p1.y);
    } else if (seg.type === "curve") {
      ctx.moveTo(seg.p0.x, seg.p0.y);
      ctx.quadraticCurveTo(seg.cp.x, seg.cp.y, seg.p1.x, seg.p1.y);
    }
  });
  ctx.stroke();
  ctx.restore();
}

export function drawSwitchLevers(ctx, switchState, network, hoveredSwitchId) {
  const junctions = network.segments.filter((s) => s.type === "junction");

  junctions.forEach((junction) => {
    const pos = getSwitchLeverPosition(junction);
    const isHovered = hoveredSwitchId === junction.id;
    const anim = switchState.leverAnim.get(junction.id) ?? 0;
    const isManual = switchState.overrides.has(junction.id);
    const accent = junction.activeBranch === 0 ? "#22d3ee" : "#f43f5e";

    ctx.save();

    // Connector line from switch housing to junction
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(junction.p0.x, junction.p0.y);
    ctx.stroke();

    // Switch housing box
    ctx.fillStyle = "rgba(11, 17, 31, 0.96)";
    ctx.strokeStyle = isHovered ? "#facc15" : accent;
    ctx.lineWidth = isHovered ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.roundRect(pos.x - 24, pos.y - 14, 48, 28, 7);
    ctx.fill();
    ctx.stroke();

    // Animated toggle track & knob
    ctx.fillStyle = "rgba(148, 163, 184, 0.25)";
    ctx.beginPath();
    ctx.roundRect(pos.x - 14, pos.y - 5, 28, 10, 5);
    ctx.fill();

    const knobX = pos.x - 8 + anim * 16;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(knobX, pos.y, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Small tag above/below switch
    ctx.fillStyle = isManual ? "#facc15" : "#94a3b8";
    ctx.font = "700 8.5px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(isManual ? "SW·LOCK" : "SW·AUTO", pos.x, pos.y + 22);

    ctx.restore();
  });

  // Floating route-change notifications
  switchState.notifications.forEach((note) => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, note.life * 1.4);
    ctx.fillStyle = "rgba(7, 11, 20, 0.92)";
    ctx.strokeStyle = note.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(note.x - 76, note.y - 13, 152, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = note.color;
    ctx.font = "700 10.5px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(note.text, note.x, note.y);
    ctx.restore();
  });
}
