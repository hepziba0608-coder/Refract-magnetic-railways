/**
 * Railway Obstacles & Polarity Gates
 * Adds overload barriers (hard track blocks) and polarity-keyed gates
 * that repel mismatched cargo or allow matching polarity through.
 */

export function createObstacleState() {
  return {
    alerts: [], // { x, y, text, color, life }
  };
}

export function updateObstacles(obstacles, obstacleState, shuttle, dt) {
  for (const obs of obstacles) {
    if (obs.cooldown > 0) {
      obs.cooldown = Math.max(0, obs.cooldown - dt);
    }

    const dist = Math.hypot(shuttle.position.x - obs.x, shuttle.position.y - obs.y);
    if (dist <= obs.radius && obs.cooldown <= 0) {
      const blocked =
        obs.type === "barrier" || (obs.type === "polarity-gate" && shuttle.polarity !== obs.requiredPolarity);

      if (blocked) {
        obs.cooldown = 0.9;
        shuttle.reverseDirection();
        shuttle.currentSpeed = -shuttle.currentSpeed * 0.65;
        obstacleState.alerts.push({
          x: obs.x,
          y: obs.y - 28,
          text: obs.type === "barrier" ? "BARRIER BLOCKED!" : `GATE REQ: ${obs.requiredPolarity}`,
          color: "#fb7185",
          life: 1,
        });
      }
    }
  }

  for (let i = obstacleState.alerts.length - 1; i >= 0; i -= 1) {
    const alert = obstacleState.alerts[i];
    alert.y -= dt * 20;
    alert.life -= dt * 0.85;
    if (alert.life <= 0) {
      obstacleState.alerts.splice(i, 1);
    }
  }
}

export function drawObstacles(ctx, obstacles, obstacleState, pulsePhase) {
  obstacles.forEach((obs) => {
    const isBarrier = obs.type === "barrier";
    const color = isBarrier
      ? "#f43f5e"
      : obs.requiredPolarity === "+"
      ? "#22d3ee"
      : "#f43f5e";

    ctx.save();

    // Warning pulse ring
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.3 + Math.sin(pulsePhase * 3) * 0.15;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Obstacle core icon
    ctx.fillStyle = "rgba(11, 17, 31, 0.96)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(obs.x - 16, obs.y - 16, 32, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "800 12px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isBarrier ? "✕" : obs.requiredPolarity, obs.x, obs.y + 0.5);

    // Label below obstacle
    ctx.fillStyle = "rgba(7, 11, 20, 0.9)";
    ctx.beginPath();
    ctx.roundRect(obs.x - 48, obs.y + 20, 96, 18, 4);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.font = "700 9px 'JetBrains Mono', Consolas, monospace";
    ctx.fillText(
      isBarrier ? "OVERLOAD BLOCK" : `GATE REQ (${obs.requiredPolarity})`,
      obs.x,
      obs.y + 29
    );

    ctx.restore();
  });

  obstacleState.alerts.forEach((alert) => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, alert.life * 1.3);
    ctx.fillStyle = "rgba(7, 11, 20, 0.94)";
    ctx.strokeStyle = alert.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(alert.x - 68, alert.y - 12, 136, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = alert.color;
    ctx.font = "700 10px 'JetBrains Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(alert.text, alert.x, alert.y);
    ctx.restore();
  });
}
