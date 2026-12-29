/**
 * Magnetic Splitting (Refraction) System
 * Supports multiple magnetic splitting points (PRISM-01, PRISM-02, PRISM-03).
 * Each splitter divides one strong magnetic influence into weaker directional beams.
 */

export function createMagneticSplitters() {
  return [
    {
      id: "prism-splitter-01",
      label: "PRISM-01",
      junctionId: "junction-north",
      x: 640,
      y: 180,
      radius: 76,
      selectedIndex: 0,
      pulse: 0,
      routes: [
        {
          id: "p1-outer",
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
          id: "p1-central",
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
          id: "p1-reverse",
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
    },
    {
      id: "prism-splitter-02",
      label: "PRISM-02",
      junctionId: "junction-south",
      x: 660,
      y: 580,
      radius: 74,
      selectedIndex: 0,
      pulse: 0,
      routes: [
        {
          id: "p2-south",
          label: "South Line",
          strengthPct: 45,
          speedMultiplier: 0.82,
          direction: 1,
          targetSegment: "bottom-straight",
          junctionBranch: 0,
          color: "#22d3ee",
          end: { x: 525, y: 580 },
          badge: { x: 545, y: 542 },
        },
        {
          id: "p2-bypass-rev",
          label: "Bypass Rev",
          strengthPct: 30,
          speedMultiplier: 0.66,
          direction: -1,
          targetSegment: "bypass-curve-out",
          junctionBranch: 1,
          color: "#818cf8",
          end: { x: 720, y: 490 },
          badge: { x: 765, y: 495 },
        },
        {
          id: "p2-east-rev",
          label: "East Rev",
          strengthPct: 25,
          speedMultiplier: 0.6,
          direction: -1,
          targetSegment: "bottom-east-straight",
          junctionBranch: 0,
          color: "#f43f5e",
          end: { x: 790, y: 580 },
          badge: { x: 785, y: 616 },
        },
      ],
    },
    {
      id: "prism-splitter-03",
      label: "PRISM-03",
      junctionId: "junction-west",
      x: 180,
      y: 480,
      radius: 74,
      selectedIndex: 0,
      pulse: 0,
      routes: [
        {
          id: "p3-west",
          label: "West Main",
          strengthPct: 45,
          speedMultiplier: 0.8,
          direction: 1,
          targetSegment: "west-straight",
          junctionBranch: 0,
          color: "#22d3ee",
          end: { x: 180, y: 345 },
          badge: { x: 122, y: 360 },
        },
        {
          id: "p3-relay",
          label: "Relay Bay",
          strengthPct: 35,
          speedMultiplier: 0.72,
          direction: 1,
          targetSegment: "relay-curve-in",
          junctionBranch: 1,
          color: "#818cf8",
          end: { x: 268, y: 392 },
          badge: { x: 278, y: 432 },
        },
        {
          id: "p3-south-rev",
          label: "South Rev",
          strengthPct: 20,
          speedMultiplier: 0.58,
          direction: -1,
          targetSegment: "curve-sw",
          junctionBranch: 0,
          color: "#f43f5e",
          end: { x: 275, y: 575 },
          badge: { x: 275, y: 614 },
        },
      ],
    },
  ];
}

export function selectSplitRoute(splitter, index) {
  if (!splitter || index < 0 || index >= splitter.routes.length) return;
  splitter.selectedIndex = index;
  splitter.pulse = 1;
}

export function cycleSplitRoute(splitter) {
  if (!splitter) return null;
  splitter.selectedIndex = (splitter.selectedIndex + 1) % splitter.routes.length;
  splitter.pulse = 1;
  return splitter.routes[splitter.selectedIndex];
}

export function applyMagneticSplitting(splitters, shuttle, network, dt) {
  let activeRouteInfo = null;

  for (const splitter of splitters) {
    if (splitter.pulse > 0) {
      splitter.pulse = Math.max(0, splitter.pulse - dt * 2.4);
    }

    const activeRoute = splitter.routes[splitter.selectedIndex];
    const dist = Math.hypot(shuttle.position.x - splitter.x, shuttle.position.y - splitter.y);

    if (dist <= splitter.radius) {
      activeRouteInfo = { splitter, route: activeRoute };

      if (shuttle.lastSplitterId !== splitter.id) {
        shuttle.lastSplitterId = splitter.id;
        splitter.pulse = 1;
        shuttle.setSpeedMultiplier(activeRoute.speedMultiplier);
        shuttle.setDirection(activeRoute.direction);

        const junction = network.byId.get(splitter.junctionId);
        if (junction) {
          junction.activeBranch = activeRoute.junctionBranch;
        }

        if (activeRoute.direction < 0) {
          shuttle.segmentId = activeRoute.targetSegment;
          shuttle.t = 0.95;
        } else if (splitter.id === "prism-splitter-02") {
          shuttle.segmentId = activeRoute.targetSegment;
          shuttle.t = 0.04;
        }
      }
    } else if (shuttle.lastSplitterId === splitter.id && dist > splitter.radius + 20) {
      shuttle.lastSplitterId = null;
    }
  }

  return activeRouteInfo;
}

export function drawMagneticSplitters(ctx, splitters, pulsePhase, hoveredHit) {
  splitters.forEach((splitter, sIdx) => {
    const selected = splitter.routes[splitter.selectedIndex];

    ctx.save();

    splitter.routes.forEach((route, rIdx) => {
      const isSelected = rIdx === splitter.selectedIndex;
      const isHovered =
        hoveredHit && hoveredHit.splitterIndex === sIdx && hoveredHit.routeIndex === rIdx;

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
      ctx.fillText(
        `${route.label.toUpperCase()} ${route.strengthPct}%`,
        route.badge.x,
        route.badge.y
      );
      ctx.restore();
    });

    if (splitter.pulse > 0) {
      ctx.strokeStyle = selected.color;
      ctx.globalAlpha = splitter.pulse * 0.75;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(splitter.x, splitter.y, 20 + (1 - splitter.pulse) * 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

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
  });
}
