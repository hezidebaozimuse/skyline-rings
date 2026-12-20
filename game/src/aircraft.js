// The chase-view aircraft and the golden rings it threads.
import { PALETTE } from "./config.js";

/** Project a course point into screen space relative to the plane. */
export function project(w, horizon, plane, point) {
  const scale = 540 / Math.max(30, point.z);
  return {
    x: w / 2 + (point.x - plane.x) * scale,
    y: horizon - 95 + (point.y - plane.y) * scale,
    scale,
  };
}

export function drawRings(ctx, w, horizon, plane, rings, nextIndex) {
  const ordered = [...rings].sort((a, b) => b.z - a.z);
  for (const ring of ordered) {
    if (ring.state !== "open" || ring.z < 30) continue;
    const p = project(w, horizon, plane, ring);
    const radius = 150 * p.scale;
    const isNext = rings.indexOf(ring) === nextIndex;
    ctx.strokeStyle = isNext ? "#ffd60a" : PALETTE.ring;
    ctx.lineWidth = Math.max(2, 15 * p.scale);
    ctx.shadowColor = PALETTE.ring;
    ctx.shadowBlur = 20 * p.scale;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, 7);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,255,255,.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius * 0.8, 0, 7);
    ctx.stroke();
    if (isNext && radius > 26) {
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${Math.min(30, radius * 0.4)}px system-ui`;
      ctx.textAlign = "center";
      ctx.fillText(String(nextIndex + 1), p.x, p.y - radius - 10);
    }
  }
}

export function drawAircraft(ctx, w, h, plane, t) {
  const cx = w / 2 + plane.shakeX;
  const cy = h * 0.72 + Math.sin(t * 0.08) * 4 + plane.shakeY;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank);
  // Main wing with lit tips.
  ctx.fillStyle = PALETTE.wing;
  ctx.beginPath();
  ctx.moveTo(-196, 28);
  ctx.lineTo(-34, -6);
  ctx.lineTo(34, -6);
  ctx.lineTo(196, 28);
  ctx.lineTo(202, 44);
  ctx.lineTo(30, 20);
  ctx.lineTo(-30, 20);
  ctx.lineTo(-202, 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f1fa8c";
  ctx.fillRect(-202, 38, 36, 8);
  ctx.fillRect(166, 38, 36, 8);
  // Navigation lights: red left, green right.
  ctx.fillStyle = "#ff2222";
  ctx.beginPath(); ctx.arc(-198, 34, 6, 0, 7); ctx.fill();
  ctx.fillStyle = "#22ff66";
  ctx.beginPath(); ctx.arc(198, 34, 6, 0, 7); ctx.fill();
  // Fuselage and glowing canopy with lit instruments.
  ctx.fillStyle = PALETTE.fuselage;
  ctx.beginPath();
  ctx.ellipse(0, 0, 31, 80, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.canopy;
  ctx.beginPath();
  ctx.ellipse(0, -36, 20, 35, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.lamp;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-10 + i * 10, -20, 3.4, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = "#7bf1a8";
  ctx.fillRect(-13, -8, 26, 5);
  // Tailplane, fin and registration.
  ctx.fillStyle = PALETTE.wing;
  ctx.beginPath();
  ctx.moveTo(-54, 74);
  ctx.lineTo(0, 52);
  ctx.lineTo(54, 74);
  ctx.lineTo(47, 87);
  ctx.lineTo(-47, 87);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("HZ-01", 0, 36);
  ctx.restore();
}

/** Bottom-centre instrument strip: attitude ball plus three lit gauges. */
export function drawInstrumentStrip(ctx, w, h, plane) {
  const bw = 340, bh = 74;
  const bx = w / 2 - bw / 2, by = h - bh - 14;
  ctx.fillStyle = "rgba(8,30,52,.78)";
  ctx.strokeStyle = "rgba(255,255,255,.4)";
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 14);
  ctx.fill();
  ctx.stroke();
  // Attitude indicator.
  const ax = bx + 52, ay = by + bh / 2, ar = 27;
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, 7);
  ctx.clip();
  ctx.translate(ax, ay);
  ctx.rotate(-plane.bank);
  ctx.fillStyle = "#3a86ff";
  ctx.fillRect(-ar, -ar + plane.pitch * 30, ar * 2, ar);
  ctx.fillStyle = "#8a5a2b";
  ctx.fillRect(-ar, plane.pitch * 30, ar * 2, ar);
  ctx.restore();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, 7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax - 16, ay);
  ctx.lineTo(ax - 5, ay);
  ctx.lineTo(ax, ay + 5);
  ctx.lineTo(ax + 5, ay);
  ctx.lineTo(ax + 16, ay);
  ctx.stroke();
  // Gauges: throttle, vertical speed, fuel.
  const gauges = [
    ["THR", plane.throttle],
    ["V/S", 0.5 + plane.climb * 0.5],
    ["FUEL", plane.fuel],
  ];
  gauges.forEach(([name, frac], i) => {
    const gx = bx + 112 + i * 76;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px system-ui";
    ctx.textAlign = "left";
    ctx.fillText(name, gx, by + 24);
    ctx.fillStyle = "rgba(255,255,255,.25)";
    ctx.fillRect(gx, by + 32, 58, 9);
    ctx.fillStyle = frac < 0.18 ? "#ef476f" : "#8ac926";
    ctx.fillRect(gx, by + 32, 58 * Math.max(0, Math.min(1, frac)), 9);
  });
}
