import { getInteractionType, getPolarityColor, toggleComponentPolarity } from "./polarity.js";

/**
 * Interactive Magnetic Junctions
 * Junction routing behavior depends on the active magnetic polarity between
 * the junction and the approaching cargo shuttle:
 * - Opposite polarities (+ <-> -) ATTRACT -> routes onto Outer Loop (branch 0)
 * - Like polarities (+ <-> + or - <-> -) REPEL -> deflects onto Central Line (branch 1)
 */

export function toggleJunctionPolarity(junction) {
  toggleComponentPolarity(junction);
  junction.pulse = 1;
  return junction.polarity;
}

export function updateMagneticJunctions(network, shuttle, dt) {
  const junctions = network.segments.filter((s) => s.type === "junction");

  junctions.forEach((junction) => {
    if (junction.pulse > 0) {
      junction.pulse = Math.max(0, junction.pulse - dt * 2.2);
    }

    const polarity = junction.polarity || "+";
    const interaction = getInteractionType(shuttle.polarity, polarity);

    // Junction route depends on active magnetic polarity interaction
    junction.activeBranch = interaction === "ATTRACT" ? 0 : 1;
    junction.lastInteraction = interaction;

    const dist = Math.hypot(shuttle.position.x - junction.p0.x, shuttle.position.y - junction.p0.y);
    if (dist <= 48 && shuttle.lastJunctionId !== junction.id) {
      shuttle.lastJunctionId = junction.id;
      junction.pulse = 1;
    } else if (shuttle.lastJunctionId === junction.id && dist > 64) {
      shuttle.lastJunctionId = null;
    }
  });
}

export function drawInteractiveJunctions(ctx, network, shuttle, pulsePhase, hoveredJunctionId) {
  const junctions = network.segments.filter((s) => s.type === "junction");

  junctions.forEach((junction) => {
    const { x, y } = junction.p0;
    const polarity = junction.polarity || "+";
    const color = getPolarityColor(polarity);
    const isHovered = hoveredJunctionId === junction.id;
    const active = junction.branches[junction.activeBranch] || junction.branches[0];
    const interaction = getInteractionType(shuttle.polarity, polarity);

    ctx.save();

    // Polarity field ring around junction
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.25 + Math.sin(pulsePhase * 1.5) * 0.08;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Pulse ring on switch or cargo pass
    if (junction.pulse > 0) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = junction.pulse * 0.8;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(x, y, 22 + (1 - junction.pulse) * 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Active directional beam along selected railway branch
    ctx.strokeStyle = interaction === "ATTRACT" ? "#34d399" : "#fb7185";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(active.preview.x, active.preview.y);
    ctx.stroke();

    // Junction core disc
    const radius = isHovered ? 23 : 20;
    ctx.fillStyle = "rgba(11, 17, 31, 0.97)";
    ctx.strokeStyle = isHovered ? "#facc15" : color;
    ctx.lineWidth = isHovered ? 3 : 2.2;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Polarity symbol (+ / -) inside junction
    ctx.fillStyle = color;
    ctx.font = "800 15px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(polarity, x, y + 0.5);

    // Label showing junction ID, polarity, and polarity-driven behavior
    const labelY = y > 400 ? y + 46 : y - 42;
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 10.5px 'JetBrains Mono', Consolas, monospace";
    ctx.fillText(
      `${junction.label} (${polarity}) · ${interaction} → ${active.label.toUpperCase()}`,
      x,
      labelY
    );

    ctx.restore();
  });
}
