/**
 * Magnetic Splitting (Refraction) System
 * Splits one strong incoming magnetic influence (100%) into three weaker
 * directional beams. Players can select which split route cargo follows.
 */

export function createMagneticSplitter() {
  return {
    id: "prism-splitter-01",
    label: "PRISM-01",
    x: 640,
    y: 180,
    radius: 76,
    selectedIndex: 0,
    pulse: 0,
    routes: [
      {
        id: "split-outer",
        label: "Outer",
        strengthPct: 40,
        speedMultiplier: 0.78,
        direction: 1,
        targetSegment: "top-east-straight",
        junctionBranch: 0,
        color: "#22d3ee",
        end: { x: 785, y: 180 },
        badge: { x: 765, y: 142 },
      },
      {
        id: "split-central",
        label: "Central",
        strengthPct: 35,
        speedMultiplier: 0.7,
        direction: 1,
        targetSegment: "bypass-curve-in",
        junctionBranch: 1,
        color: "#818cf8",
        end: { x: 722, y: 278 },
        badge: { x: 775, y: 256 },
      },
      {
        id: "split-reverse",
        label: "Refract Rev",
        strengthPct: 25,
        speedMultiplier: 0.6,
        direction: -1,
        targetSegment: "top-straight",
        junctionBranch: 0,
        color: "#f43f5e",
        end: { x: 515, y: 180 },
        badge: { x: 535, y: 142 },
      },
    ],
  };
}

export function selectSplitRoute(splitter, index) {
  if (index < 0 || index >= splitter.routes.length) return;
  splitter.selectedIndex = index;
  splitter.pulse = 1;
}

export function cycleSplitRoute(splitter) {
  splitter.selectedIndex = (splitter.selectedIndex + 1) % splitter.routes.length;
  splitter.pulse = 1;
  return splitter.routes[splitter.selectedIndex];
}

export function applyMagneticSplitting(splitter, shuttle, network, dt) {
  if (splitter.pulse > 0) {
    splitter.pulse = Math.max(0, splitter.pulse - dt * 2.4);
  }

  const activeRoute = splitter.routes[splitter.selectedIndex];
  const junction = network.byId.get("junction-north");
  if (junction) {
    junction.activeBranch = activeRoute.junctionBranch;
  }

  const dist = Math.hypot(shuttle.position.x - splitter.x, shuttle.position.y - splitter.y);
  if (dist <= splitter.radius) {
    if (shuttle.lastSplitterId !== splitter.id) {
      shuttle.lastSplitterId = splitter.id;
      splitter.pulse = 1;
      shuttle.setSpeedMultiplier(activeRoute.speedMultiplier);
      shuttle.setDirection(activeRoute.direction);

      if (activeRoute.direction < 0) {
        shuttle.segmentId = activeRoute.targetSegment;
        shuttle.t = 0.96;
      }
    }
    return activeRoute;
  }

  if (shuttle.lastSplitterId === splitter.id && dist > splitter.radius + 20) {
    shuttle.lastSplitterId = null;
  }

  return null;
}

export function drawMagneticSplitter(ctx, splitter, pulsePhase, hoveredRouteIndex) {
  const selected = splitter.routes[splitter.selectedIndex];

  ctx.save();

  // Incoming primary 100% magnetic beam from the West
  const inGrad = ctx.createLinearGradient(450, splitter.y, splitter.x, splitter.y);
  inGrad.addColorStop(0, "rgba(34, 211, 238, 0.05)");
  inGrad.addColorStop(1, "rgba(34, 211, 238, 0.65)");
  ctx.strokeStyle = inGrad;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(450, splitter.y);
  ctx.lineTo(splitter.x, splitter.y);
  ctx.stroke();

  // Split directional beams (weaker refracted rays)
  splitter.routes.forEach((route, idx) => {
    const isSelected = idx === splitter.selectedIndex;
    const isHovered = idx === hoveredRouteIndex;

    ctx.save();
    ctx.strokeStyle = route.color;
    ctx.globalAlpha = isSelected ? 0.92 : isHovered ? 0.72 : 0.28;
    ctx.lineWidth = isSelected ? 3.5 : 1.8;
    ctx.setLineDash(isSelected ? [8, 6] : [4, 6]);
    ctx.lineDashOffset = isSelected ? -pulsePhase * 22 : 0;

    ctx.beginPath();
    ctx.moveTo(splitter.x, splitter.y);
    ctx.lineTo(route.end.x, route.end.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead at end of split ray
    const angle = Math.atan2(route.end.y - splitter.y, route.end.x - splitter.x);
    ctx.translate(route.end.x, route.end.y);
    ctx.rotate(angle);
    ctx.fillStyle = route.color;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-6, -4.5);
    ctx.lineTo(-6, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Clickable split route badge showing weaker percentage
    ctx.save();
    ctx.fillStyle = isSelected ? "rgba(15, 23, 42, 0.98)" : "rgba(11, 17, 31, 0.88)";
    ctx.strokeStyle = isHovered ? "#facc15" : route.color;
    ctx.lineWidth = isSelected ? 2 : 1.2;
    ctx.globalAlpha = isSelected || isHovered ? 1 : 0.75;
    ctx.beginPath();
    ctx.roundRect(route.badge.x - 42, route.badge.y - 12, 84, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isSelected ? "#f8fafc" : route.color;
    ctx.font = "700 9.5px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${route.label.toUpperCase()} ${route.strengthPct}%`, route.badge.x, route.badge.y);
    ctx.restore();
  });

  // Prism trigger pulse
  if (splitter.pulse > 0) {
    ctx.strokeStyle = selected.color;
    ctx.globalAlpha = splitter.pulse * 0.75;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(splitter.x, splitter.y, 20 + (1 - splitter.pulse) * 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Central Refraction Prism Crystal
  ctx.save();
  ctx.translate(splitter.x, splitter.y);
  ctx.fillStyle = "rgba(11, 17, 31, 0.98)";
  ctx.strokeStyle = selected.color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(18, 0);
  ctx.lineTo(0, 18);
  ctx.lineTo(-18, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = selected.color;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}
