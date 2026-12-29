import { getInteractionType, getPolarityColor } from "./polarity.js";

/**
 * Magnetic Influence System
 * Defines magnetic field emitters around key railway components, visualizes
 * their field rings & directional flux, and applies + / - polarity interactions.
 */

export function createMagneticFields() {
  return [
    {
      id: "mag-east-refinery",
      label: "M-02",
      x: 960,
      y: 380,
      radius: 96,
      polarity: "+", // "+", "-", "OFF"
      linkedJunctionId: null,
      pulse: 0,
    },
    {
      id: "mag-south-junction",
      label: "M-03",
      x: 470,
      y: 580,
      radius: 88,
      polarity: "+",
      linkedJunctionId: null,
      pulse: 0,
    },
    {
      id: "mag-west-corridor",
      label: "M-04",
      x: 180,
      y: 380,
      radius: 96,
      polarity: "-",
      linkedJunctionId: null,
      pulse: 0,
    },
  ];
}

export function cycleFieldPolarity(field) {
  const order = ["+", "-", "OFF"];
  const idx = order.indexOf(field.polarity);
  field.polarity = order[(idx + 1) % order.length];
  field.pulse = 1;
  return field.polarity;
}

export function applyMagneticInfluence(fields, shuttle, network, dt) {
  let activeInfo = null;

  for (const field of fields) {
    if (field.pulse > 0) {
      field.pulse = Math.max(0, field.pulse - dt * 2.2);
    }

    if (field.polarity === "OFF") continue;

    const dist = Math.hypot(shuttle.position.x - field.x, shuttle.position.y - field.y);
    if (dist <= field.radius) {
      const interaction = getInteractionType(shuttle.polarity, field.polarity);
      activeInfo = { field, interaction };

      if (field.linkedJunctionId) {
        const junction = network.byId.get(field.linkedJunctionId);
        if (junction) {
          junction.activeBranch = interaction === "ATTRACT" ? 0 : 1;
        }
      }

      if (shuttle.lastFieldId !== field.id) {
        shuttle.lastFieldId = field.id;
        field.pulse = 1;
        if (interaction === "REPEL") {
          shuttle.reverseDirection();
          shuttle.setSpeedMultiplier(0.85);
        } else {
          shuttle.setSpeedMultiplier(1.12);
        }
      }
    } else if (shuttle.lastFieldId === field.id && dist > field.radius + 18) {
      shuttle.lastFieldId = null;
    }
  }

  return activeInfo;
}

export function drawMagneticFields(ctx, fields, shuttle, pulsePhase, hoveredFieldId) {
  fields.forEach((field) => {
    const color = getPolarityColor(field.polarity);
    const isHovered = hoveredFieldId === field.id;
    const isOff = field.polarity === "OFF";

    ctx.save();

    if (!isOff) {
      const grad = ctx.createRadialGradient(
        field.x,
        field.y,
        12,
        field.x,
        field.y,
        field.radius
      );
      grad.addColorStop(
        0,
        field.polarity === "+" ? "rgba(34, 211, 238, 0.16)" : "rgba(244, 63, 94, 0.16)"
      );
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(field.x, field.y, field.radius, 0, Math.PI * 2);
      ctx.fill();

      // Animated concentric rings (inward for +, outward for -)
      for (let r = 0; r < 2; r += 1) {
        const raw = (pulsePhase * 0.45 + r * 0.5) % 1;
        const phase = field.polarity === "+" ? 1 - raw : raw;
        const ringRadius = 24 + phase * (field.radius - 24);
        ctx.strokeStyle = color;
        ctx.globalAlpha = (1 - raw) * 0.45;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(field.x, field.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Orbital magnetic flux sparks (+ clockwise, - counter-clockwise)
      const dirSign = field.polarity === "+" ? 1 : -1;
      for (let s = 0; s < 3; s += 1) {
        const orbitAngle = pulsePhase * 1.4 * dirSign + (s * Math.PI * 2) / 3;
        const ox = field.x + Math.cos(orbitAngle) * (field.radius * 0.62);
        const oy = field.y + Math.sin(orbitAngle) * (field.radius * 0.62);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(ox, oy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (field.pulse > 0) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = field.pulse * 0.8;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(field.x, field.y, 24 + (1 - field.pulse) * (field.radius - 16), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = isHovered ? "#facc15" : color;
    ctx.globalAlpha = isOff ? 0.3 : isHovered ? 0.9 : 0.42;
    ctx.lineWidth = isHovered ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.arc(field.x, field.y, field.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const badgeX = field.linkedJunctionId ? field.x - 44 : field.x + 36;
    const badgeY = field.linkedJunctionId ? field.y + 34 : field.y;

    ctx.fillStyle = "rgba(11, 17, 31, 0.95)";
    ctx.strokeStyle = isHovered ? "#facc15" : color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(badgeX - 26, badgeY - 12, 52, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "700 11px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${field.label}:${field.polarity}`, badgeX, badgeY);

    ctx.restore();
  });

  if (shuttle.lastFieldId) {
    const active = fields.find((f) => f.id === shuttle.lastFieldId && f.polarity !== "OFF");
    if (active) {
      const interaction = getInteractionType(shuttle.polarity, active.polarity);
      const tetherColor = interaction === "ATTRACT" ? "#34d399" : "#fb7185";
      ctx.save();
      ctx.strokeStyle = tetherColor;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = interaction === "ATTRACT" ? -pulsePhase * 22 : pulsePhase * 22;
      ctx.beginPath();
      ctx.moveTo(active.x, active.y);
      ctx.lineTo(shuttle.position.x, shuttle.position.y);
      ctx.stroke();
      ctx.restore();
    }
  }
}
