/**
 * Magnetic Polarity System (+ / -)
 * Handles positive and negative polarity on railway components (stations, coils, cargo),
 * renders polarity indicators, and computes directional attraction/repulsion interactions.
 */

export function getPolarityColor(polarity) {
  if (polarity === "+") return "#22d3ee";
  if (polarity === "-") return "#f43f5e";
  return "#64748b";
}

export function getInteractionType(polarityA, polarityB) {
  if (polarityA === "OFF" || polarityB === "OFF") return "NONE";
  return polarityA === polarityB ? "REPEL" : "ATTRACT";
}

export function toggleComponentPolarity(component) {
  component.polarity = component.polarity === "+" ? "-" : "+";
  return component.polarity;
}

export function drawStationPolarityIndicators(ctx, stations, pulsePhase, hoveredStationId) {
  stations.forEach((station) => {
    const polarity = station.polarity || "+";
    const color = getPolarityColor(polarity);
    const isHovered = hoveredStationId === station.id;
    const badgeX = station.x + station.width - 16;
    const badgeY = station.y + 14;

    ctx.save();

    // Subtle polarity aura around station
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.16 + Math.sin(pulsePhase * 1.4) * 0.06;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(station.x - 5, station.y - 5, station.width + 10, station.height + 10, 13);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Clickable + / - badge
    ctx.fillStyle = "rgba(11, 17, 31, 0.96)";
    ctx.strokeStyle = isHovered ? "#facc15" : color;
    ctx.lineWidth = isHovered ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.arc(badgeX, badgeY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "800 13px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(polarity, badgeX, badgeY + 0.5);

    ctx.restore();
  });
}

export function drawComponentPolarityLinks(ctx, stations, fields, pulsePhase) {
  // Visualize directional attraction/repulsion between nearby stations and coils
  const pairs = [
    { stationId: "east-refinery", fieldId: "mag-east-refinery" },
    { stationId: "south-terminal", fieldId: "mag-south-junction" },
  ];

  pairs.forEach(({ stationId, fieldId }) => {
    const station = stations.find((s) => s.id === stationId);
    const field = fields.find((f) => f.id === fieldId);
    if (!station || !field || field.polarity === "OFF") return;

    const sx = station.x + station.width / 2;
    const sy = station.y + station.height / 2;
    const interaction = getInteractionType(station.polarity, field.polarity);
    const color = interaction === "ATTRACT" ? "#34d399" : "#fb7185";

    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.6;
    ctx.setLineDash(interaction === "ATTRACT" ? [6, 4] : [3, 6]);
    ctx.lineDashOffset = interaction === "ATTRACT" ? -pulsePhase * 16 : pulsePhase * 16;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(field.x, field.y);
    ctx.stroke();
    ctx.restore();
  });
}
