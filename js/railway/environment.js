import {
  PYLONS,
  SIGNALS,
  STATIONS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  evaluateSegment,
  getSegmentLength,
} from "./trackData.js";

const AMBIENT_MOTES = Array.from({ length: 28 }, (_, i) => ({
  x: ((i * 173) % (WORLD_WIDTH - 120)) + 60,
  y: ((i * 97) % (WORLD_HEIGHT - 120)) + 60,
  radius: 1.2 + (i % 3) * 0.7,
  speed: 0.35 + (i % 4) * 0.18,
  phase: i * 0.7,
}));

function traceSegmentPath(ctx, segment) {
  if (segment.type === "straight") {
    ctx.moveTo(segment.p0.x, segment.p0.y);
    ctx.lineTo(segment.p1.x, segment.p1.y);
  } else if (segment.type === "curve") {
    ctx.moveTo(segment.p0.x, segment.p0.y);
    ctx.quadraticCurveTo(segment.cp.x, segment.cp.y, segment.p1.x, segment.p1.y);
  }
}

export function drawBackgroundElements(ctx, pulsePhase, showGrid) {
  const radial = ctx.createRadialGradient(
    WORLD_WIDTH * 0.5,
    WORLD_HEIGHT * 0.48,
    70,
    WORLD_WIDTH * 0.5,
    WORLD_HEIGHT * 0.5,
    WORLD_WIDTH * 0.68
  );
  radial.addColorStop(0, "rgba(19, 34, 64, 0.72)");
  radial.addColorStop(0.6, "rgba(10, 17, 32, 0.92)");
  radial.addColorStop(1, "rgba(7, 11, 20, 1)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  if (showGrid) {
    ctx.strokeStyle = "rgba(34, 211, 238, 0.055)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= WORLD_WIDTH; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_HEIGHT);
    }
    for (let y = 0; y <= WORLD_HEIGHT; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_WIDTH, y);
    }
    ctx.stroke();
  }

  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.6)";
  ctx.beginPath();
  ctx.roundRect(240, 235, 390, 290, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(34, 211, 238, 0.09)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cx = 435;
  const cy = 380;
  ctx.strokeStyle = "rgba(129, 140, 248, 0.16)";
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(129, 140, 248, 0.13)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(70, 380);
  ctx.lineTo(1130, 380);
  ctx.moveTo(570, 48);
  ctx.lineTo(570, 712);
  ctx.stroke();
  ctx.restore();

  AMBIENT_MOTES.forEach((mote, i) => {
    const alpha = 0.2 + (Math.sin(pulsePhase * mote.speed + mote.phase) + 1) * 0.22;
    ctx.fillStyle = i % 2 === 0 ? `rgba(34, 211, 238, ${alpha})` : `rgba(244, 63, 94, ${alpha})`;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.strokeStyle = "rgba(34, 211, 238, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(42, 42, WORLD_WIDTH - 84, WORLD_HEIGHT - 84);
}

export function drawSurroundings(ctx, pulsePhase) {
  PYLONS.forEach((pylon, idx) => {
    const glow = 0.5 + Math.sin(pulsePhase * 1.6 + idx) * 0.35;
    ctx.save();
    ctx.fillStyle = "rgba(13, 21, 38, 0.96)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pylon.x, pylon.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = idx % 2 === 0 ? `rgba(34, 211, 238, ${glow})` : `rgba(244, 63, 94, ${glow})`;
    ctx.beginPath();
    ctx.arc(pylon.x, pylon.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  SIGNALS.forEach((signal, idx) => {
    const blink = 0.45 + Math.sin(pulsePhase * 2.1 + idx * 1.3) * 0.4;
    ctx.save();
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(signal.x - 6, signal.y - 6, 12, 12, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = signal.color;
    ctx.globalAlpha = blink;
    ctx.beginPath();
    ctx.arc(signal.x, signal.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

export function drawTracks(ctx, network, pulsePhase) {
  const trackSegments = network.segments.filter((s) => s.type !== "junction");

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(15, 23, 42, 0.96)";
  ctx.lineWidth = 28;
  ctx.beginPath();
  trackSegments.forEach((seg) => traceSegmentPath(ctx, seg));
  ctx.stroke();

  ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
  ctx.lineWidth = 31;
  ctx.beginPath();
  trackSegments.forEach((seg) => traceSegmentPath(ctx, seg));
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
  ctx.lineWidth = 3;
  trackSegments.forEach((seg) => {
    const length = getSegmentLength(seg);
    const count = Math.max(2, Math.floor(length / 22));
    for (let i = 0; i <= count; i += 1) {
      const { x, y, angle } = evaluateSegment(seg, i / count);
      const nx = Math.cos(angle + Math.PI / 2) * 11;
      const ny = Math.sin(angle + Math.PI / 2) * 11;
      ctx.beginPath();
      ctx.moveTo(x - nx, y - ny);
      ctx.lineTo(x + nx, y + ny);
      ctx.stroke();
    }
  });
  ctx.restore();

  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 14;
  ctx.beginPath();
  trackSegments.forEach((seg) => traceSegmentPath(ctx, seg));
  ctx.stroke();

  ctx.strokeStyle = "#0b1120";
  ctx.lineWidth = 9;
  ctx.beginPath();
  trackSegments.forEach((seg) => traceSegmentPath(ctx, seg));
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.lineCap = "round";
  trackSegments.forEach((seg, idx) => {
    ctx.strokeStyle = seg.isAccent
      ? "rgba(244, 63, 94, 0.72)"
      : `rgba(34, 211, 238, ${0.65 + Math.sin(pulsePhase) * 0.15})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    traceSegmentPath(ctx, seg);
    ctx.stroke();

    // Animated magnetic energy pulse gliding along each rail segment
    const pulseT = (pulsePhase * 0.22 + idx * 0.19) % 1;
    const pt = evaluateSegment(seg, pulseT);
    ctx.fillStyle = seg.isAccent ? "#fb7185" : "#67e8f9";
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
  ctx.restore();
}

export function drawStations(ctx, pulsePhase) {
  STATIONS.forEach((station) => {
    ctx.save();
    ctx.fillStyle = "rgba(13, 21, 38, 0.94)";
    ctx.strokeStyle = station.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(station.x, station.y, station.width, station.height, 10);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.35 + Math.sin(pulsePhase * 1.5) * 0.18;
    ctx.fillStyle = station.accent;
    ctx.globalAlpha = pulse;
    if (station.platformSide === "left") {
      ctx.fillRect(station.x + 6, station.y + 10, 5, station.height - 20);
    } else if (station.platformSide === "top") {
      ctx.fillRect(station.x + 12, station.y + 6, station.width - 24, 4);
    } else {
      ctx.fillRect(station.x + 12, station.y + station.height - 10, station.width - 24, 4);
    }
    ctx.globalAlpha = 1;

    const cx = station.x + station.width / 2;
    const cy = station.y + station.height / 2;
    ctx.fillStyle = "#f1f5f9";
    ctx.font = "700 12px 'Orbitron', 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(station.name, cx, cy - 7);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 9.5px 'JetBrains Mono', Consolas, monospace";
    ctx.fillText(station.subtitle, cx, cy + 10);
    ctx.restore();
  });
}

export function drawJunctions(ctx, network, pulsePhase, hoveredJunctionId) {
  const junctions = network.segments.filter((s) => s.type === "junction");

  junctions.forEach((junction) => {
    const { x, y } = junction.p0;
    const isHovered = hoveredJunctionId === junction.id;
    const active = junction.branches[junction.activeBranch];

    ctx.save();

    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(active.preview.x, active.preview.y);
    ctx.stroke();

    const radius = isHovered ? 22 : 19;
    ctx.fillStyle = "rgba(11, 17, 31, 0.96)";
    ctx.strokeStyle = isHovered ? "#facc15" : "#22d3ee";
    ctx.lineWidth = isHovered ? 3 : 2;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pulsePhase * 0.4);
    ctx.fillStyle = junction.activeBranch === 0 ? "#22d3ee" : "#f43f5e";
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 11px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    const labelY = junction.p0.y > 400 ? y + 36 : y - 28;
    ctx.fillText(`${junction.label}: ${active.label.toUpperCase()}`, x, labelY);
    ctx.restore();
  });
}
