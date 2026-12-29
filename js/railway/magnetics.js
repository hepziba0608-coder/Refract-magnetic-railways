/**
 * Magnetic Influence System
 * Defines magnetic field emitters around key railway components, visualizes
 * their field rings & directional flux, and applies polarity influence to cargo.
 */

export function createMagneticFields() {
  return [
    {
      id: "mag-north-junction",
      label: "M-01",
      x: 640,
      y: 180,
      radius: 92,
      polarity: "N", // "N" (Forward/Outer), "S" (Reverse/Central), "OFF"
      linkedJunctionId: "junction-north",
      pulse: 0,
    },
    {
      id: "mag-east-refinery",
      label: "M-02",
      x: 960,
      y: 380,
      radius: 96,
      polarity: "N",
      linkedJunctionId: null,
      pulse: 0,
    },
    {
      id: "mag-south-junction",
      label: "M-03",
      x: 660,
      y: 580,
      radius: 92,
      polarity: "N",
      linkedJunctionId: "junction-south",
      pulse: 0,
    },
    {
      id: "mag-west-corridor",
      label: "M-04",
      x: 180,
      y: 380,
      radius: 96,
      polarity: "S",
      linkedJunctionId: null,
      pulse: 0,
    },
  ];
}

export function cycleFieldPolarity(field) {
  const order = ["N", "S", "OFF"];
  const idx = order.indexOf(field.polarity);
  field.polarity = order[(idx + 1) % order.length];
  field.pulse = 1;
  return field.polarity;
}

export function getPolarityColor(polarity) {
  if (polarity === "N") return "#22d3ee";
  if (polarity === "S") return "#f43f5e";
  return "#64748b";
}

export function applyMagneticInfluence(fields, shuttle, network, dt) {
  let activeField = null;

  for (const field of fields) {
    if (field.pulse > 0) {
      field.pulse = Math.max(0, field.pulse - dt * 2.2);
    }

    if (field.polarity === "OFF") continue;

    const dist = Math.hypot(shuttle.position.x - field.x, shuttle.position.y - field.y);
    if (dist <= field.radius) {
      activeField = field;

      // Sync linked junction branch with magnetic polarity
      if (field.linkedJunctionId) {
        const junction = network.byId.get(field.linkedJunctionId);
        if (junction) {
          junction.activeBranch = field.polarity === "N" ? 0 : 1;
        }
      }

      // Trigger direction change once per entry into this field
      if (shuttle.lastFieldId !== field.id) {
        shuttle.lastFieldId = field.id;
        field.pulse = 1;
        shuttle.setDirection(field.polarity === "N" ? 1 : -1);
      }
    } else if (shuttle.lastFieldId === field.id && dist > field.radius + 18) {
      shuttle.lastFieldId = null;
    }
  }

  return activeField;
}

export function drawMagneticFields(ctx, fields, shuttle, pulsePhase, hoveredFieldId) {
  fields.forEach((field) => {
    const color = getPolarityColor(field.polarity);
    const isHovered = hoveredFieldId === field.id;
    const isOff = field.polarity === "OFF";

    ctx.save();

    // Outer magnetic influence zone
    if (!isOff) {
      const grad = ctx.createRadialGradient(
        field.x,
        field.y,
        12,
        field.x,
        field.y,
        field.radius
      );
      grad.addColorStop(0, field.polarity === "N" ? "rgba(34, 211, 238, 0.16)" : "rgba(244, 63, 94, 0.16)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(field.x, field.y, field.radius, 0, Math.PI * 2);
      ctx.fill();

      // Animated concentric flux rings
      for (let r = 0; r < 2; r += 1) {
        const phase = (pulsePhase * 0.45 + r * 0.5) % 1;
        const ringRadius = 24 + phase * (field.radius - 24);
        ctx.strokeStyle = color;
        ctx.globalAlpha = (1 - phase) * 0.45;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(field.x, field.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Trigger shockwave pulse
    if (field.pulse > 0) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = field.pulse * 0.8;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(field.x, field.y, 24 + (1 - field.pulse) * (field.radius - 16), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Field boundary ring
    ctx.strokeStyle = isHovered ? "#facc15" : color;
    ctx.globalAlpha = isOff ? 0.3 : isHovered ? 0.9 : 0.42;
    ctx.lineWidth = isHovered ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.arc(field.x, field.y, field.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Emitter coil node badge (offset slightly so it doesn't obscure junction center)
    const badgeX = field.linkedJunctionId ? field.x - 44 : field.x + 36;
    const badgeY = field.linkedJunctionId ? field.y + 34 : field.y;

    ctx.fillStyle = "rgba(11, 17, 31, 0.95)";
    ctx.strokeStyle = isHovered ? "#facc15" : color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(badgeX - 24, badgeY - 12, 48, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "700 10.5px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${field.label}:${field.polarity}`, badgeX, badgeY);

    ctx.restore();
  });

  // Active magnetic tether between field emitter and cargo shuttle
  if (shuttle.lastFieldId) {
    const active = fields.find((f) => f.id === shuttle.lastFieldId && f.polarity !== "OFF");
    if (active) {
      const color = getPolarityColor(active.polarity);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -pulsePhase * 18;
      ctx.beginPath();
      ctx.moveTo(active.x, active.y);
      ctx.lineTo(shuttle.position.x, shuttle.position.y);
      ctx.stroke();
      ctx.restore();
    }
  }
}
