/**
 * 2D Magnetic Railway Environment Layout
 * Coordinates are defined in a 1200x760 world space and scaled to fit any viewport.
 */

export const WORLD_WIDTH = 1200;
export const WORLD_HEIGHT = 760;

export const STATIONS = [
  {
    id: "north-depot",
    name: "NORTH CARGO DEPOT",
    subtitle: "BAY 01 // FREIGHT",
    x: 410,
    y: 118,
    width: 220,
    height: 54,
    accent: "#22d3ee",
    platformSide: "bottom",
  },
  {
    id: "east-refinery",
    name: "PRISM REFINERY",
    subtitle: "SECTOR E // CORE",
    x: 982,
    y: 325,
    width: 162,
    height: 110,
    accent: "#f43f5e",
    platformSide: "left",
  },
  {
    id: "south-terminal",
    name: "SOUTH TERMINAL",
    subtitle: "CONCOURSE A",
    x: 480,
    y: 598,
    width: 240,
    height: 54,
    accent: "#818cf8",
    platformSide: "top",
  },
];

export const PYLONS = [
  { x: 135, y: 125 },
  { x: 330, y: 115 },
  { x: 720, y: 115 },
  { x: 1055, y: 135 },
  { x: 115, y: 380 },
  { x: 135, y: 635 },
  { x: 350, y: 650 },
  { x: 840, y: 650 },
  { x: 1055, y: 635 },
];

export const SIGNALS = [
  { x: 295, y: 152, color: "#22d3ee" },
  { x: 855, y: 152, color: "#22d3ee" },
  { x: 990, y: 270, color: "#f43f5e" },
  { x: 990, y: 490, color: "#f43f5e" },
  { x: 295, y: 608, color: "#818cf8" },
];

export const TRACK_SEGMENTS = [
  // Top straight past North Cargo Depot
  { id: "top-straight", type: "straight", p0: { x: 280, y: 180 }, p1: { x: 860, y: 180 } },
  // North-East curve
  { id: "curve-ne", type: "curve", p0: { x: 860, y: 180 }, cp: { x: 960, y: 180 }, p1: { x: 960, y: 280 } },
  // East straight past Prism Refinery
  { id: "east-straight", type: "straight", p0: { x: 960, y: 280 }, p1: { x: 960, y: 480 } },
  // South-East curve
  { id: "curve-se", type: "curve", p0: { x: 960, y: 480 }, cp: { x: 960, y: 580 }, p1: { x: 860, y: 580 } },
  // Bottom straight past South Terminal
  { id: "bottom-straight", type: "straight", p0: { x: 860, y: 580 }, p1: { x: 280, y: 580 } },
  // South-West curve
  { id: "curve-sw", type: "curve", p0: { x: 280, y: 580 }, cp: { x: 180, y: 580 }, p1: { x: 180, y: 480 } },
  // West straight
  { id: "west-straight", type: "straight", p0: { x: 180, y: 480 }, p1: { x: 180, y: 280 } },
  // North-West curve
  { id: "curve-nw", type: "curve", p0: { x: 180, y: 280 }, cp: { x: 180, y: 180 }, p1: { x: 280, y: 180 } },
  // Inner scenic spur / central bypass
  { id: "central-curve-in", type: "curve", p0: { x: 640, y: 180 }, cp: { x: 710, y: 180 }, p1: { x: 710, y: 260 }, isAccent: true },
  { id: "central-straight", type: "straight", p0: { x: 710, y: 260 }, p1: { x: 710, y: 500 }, isAccent: true },
  { id: "central-curve-out", type: "curve", p0: { x: 710, y: 500 }, cp: { x: 710, y: 580 }, p1: { x: 640, y: 580 }, isAccent: true },
];

export function evaluateSegment(segment, t) {
  if (segment.type === "straight") {
    const x = segment.p0.x + (segment.p1.x - segment.p0.x) * t;
    const y = segment.p0.y + (segment.p1.y - segment.p0.y) * t;
    const angle = Math.atan2(segment.p1.y - segment.p0.y, segment.p1.x - segment.p0.x);
    return { x, y, angle };
  }

  const u = 1 - t;
  const x = u * u * segment.p0.x + 2 * u * t * segment.cp.x + t * t * segment.p1.x;
  const y = u * u * segment.p0.y + 2 * u * t * segment.cp.y + t * t * segment.p1.y;
  const dx = 2 * u * (segment.cp.x - segment.p0.x) + 2 * t * (segment.p1.x - segment.cp.x);
  const dy = 2 * u * (segment.cp.y - segment.p0.y) + 2 * t * (segment.p1.y - segment.cp.y);
  return { x, y, angle: Math.atan2(dy, dx) };
}

export function getSegmentLength(segment) {
  if (segment.type === "straight") {
    return Math.hypot(segment.p1.x - segment.p0.x, segment.p1.y - segment.p0.y);
  }
  let len = 0;
  let prev = evaluateSegment(segment, 0);
  const steps = 16;
  for (let i = 1; i <= steps; i += 1) {
    const pt = evaluateSegment(segment, i / steps);
    len += Math.hypot(pt.x - prev.x, pt.y - prev.y);
    prev = pt;
  }
  return len;
}
