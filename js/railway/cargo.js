import { evaluateSegment, getNextSegmentId, getSegmentLength } from "./trackData.js";

/**
 * Magnetic cargo shuttle that traverses straight tracks, curved tracks,
 * and switchable junctions continuously across the connected track network.
 */
export class CargoShuttle {
  constructor(network, startSegmentId = "top-straight", speed = 165) {
    this.network = network;
    this.segmentId = startSegmentId;
    this.t = 0;
    this.speed = speed;
    this.position = { x: 0, y: 0, angle: 0 };
    this.syncPosition();
  }

  syncPosition() {
    const seg = this.network.byId.get(this.segmentId);
    if (!seg) return;
    this.position = evaluateSegment(seg, this.t);
  }

  update(dt) {
    let remaining = this.speed * dt;
    let safety = 0;

    while (remaining > 0 && safety < 8) {
      safety += 1;
      const seg = this.network.byId.get(this.segmentId);
      if (!seg) break;

      if (seg.type === "junction") {
        this.segmentId = getNextSegmentId(seg);
        this.t = 0;
        continue;
      }

      const segLength = Math.max(1, getSegmentLength(seg));
      const distLeft = (1 - this.t) * segLength;

      if (remaining < distLeft) {
        this.t += remaining / segLength;
        remaining = 0;
      } else {
        remaining -= distLeft;
        this.segmentId = getNextSegmentId(seg);
        this.t = 0;
      }
    }

    this.syncPosition();
  }

  render(ctx) {
    const { x, y, angle } = this.position;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 14;

    // Cargo carriage hull
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-18, -9, 36, 18, 5);
    ctx.fill();
    ctx.stroke();

    // Cargo energy cell
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#f43f5e";
    ctx.fillRect(-8, -4, 14, 8);

    // Front directional lamp
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(12, -3, 4, 6);

    ctx.restore();
  }
}
