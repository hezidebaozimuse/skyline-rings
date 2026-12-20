// Painted landscape: sky, sun, clouds, mountain ridges, patchwork fields,
// a winding river, a small town and the two runways, all in canvas 2D.
import { PALETTE } from "./config.js";

function ridgeHeight(seed) {
  let v = 0;
  for (let i = 1; i < 5; i++) v += (Math.sin(seed * i * 1.7 + i) * 30) / i;
  return v;
}

export function drawSky(ctx, w, horizon) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.7, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, horizon + 2);
}

export function drawSunAndClouds(ctx, w, h, t) {
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.14, 44, 0, 7);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.82)";
  for (let i = 0; i < 15; i++) {
    const span = w + 320;
    const cx = (((i * 337 - t * (2 + (i % 3))) % span) + span) % span - 160;
    const cy = 34 + ((i * 53) % Math.max(60, h * 0.3));
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 16, 0, 0, 7);
    ctx.ellipse(cx + 38, cy + 5, 42, 13, 0, 0, 7);
    ctx.fill();
  }
}

export function drawRidges(ctx, w, horizon, plane, t) {
  const layers = [
    { depth: 0.45, color: PALETTE.ridgeFar, amp: 74 },
    { depth: 0.75, color: PALETTE.ridgeNear, amp: 100 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let sx = 0; sx <= w; sx += 22) {
      const seed = (sx + plane.x * layer.depth + t * layer.depth * 2) * 0.004;
      ctx.lineTo(sx, horizon - Math.abs(ridgeHeight(seed)) * (layer.amp / 40) - layer.amp * 0.32);
    }
    ctx.lineTo(w, horizon);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawFields(ctx, w, h, horizon, plane, t) {
  const g = ctx.createLinearGradient(0, horizon, 0, h);
  g.addColorStop(0, PALETTE.fieldFar);
  g.addColorStop(1, PALETTE.fieldNear);
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, w, h - horizon);
  // Perspective field boundaries rushing under the aircraft.
  ctx.strokeStyle = "rgba(255,255,255,.22)";
  ctx.lineWidth = 2;
  for (let i = -12; i <= 12; i++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + i * 36 - plane.x * 0.4, horizon);
    ctx.lineTo(w / 2 + i * w * 0.16 - plane.x * 2.2, h);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const p = (i / 16 + t * 0.0045) % 1;
    const y = horizon + p * p * (h - horizon);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  // River bending through the valley.
  ctx.strokeStyle = PALETTE.river;
  ctx.lineWidth = 11;
  ctx.beginPath();
  for (let p = 0; p <= 1.001; p += 0.05) {
    const y = horizon + p * p * (h - horizon);
    const rx = w / 2 + Math.sin(p * 7 + t * 0.01) * w * 0.18 * p - plane.x * p * 1.6;
    if (p === 0) ctx.moveTo(rx, y);
    else ctx.lineTo(rx, y);
  }
  ctx.stroke();
  // Town rooftops sliding past on the left.
  for (let i = 0; i < 9; i++) {
    const p = (i / 9 + t * 0.0022) % 1;
    const y = horizon + 14 + p * p * (h - horizon) * 0.75;
    const s = 4 + p * 30;
    const bx = w * 0.16 - plane.x * p * 1.4 + (i % 3) * s * 1.7;
    ctx.fillStyle = i % 2 ? "#e8dcc8" : "#d9c6a5";
    ctx.fillRect(bx, y - s * 0.7, s, s * 0.7);
    ctx.fillStyle = "#b5542d";
    ctx.beginPath();
    ctx.moveTo(bx - 2, y - s * 0.7);
    ctx.lineTo(bx + s / 2, y - s * 1.15);
    ctx.lineTo(bx + s + 2, y - s * 0.7);
    ctx.closePath();
    ctx.fill();
  }
}

/** A runway in perspective; `approach` 0..1 grows it as the plane nears. */
export function drawRunway(ctx, w, horizon, plane, approach, label) {
  const rw = 20 + approach * 120;
  const topY = horizon + 26 + approach * 60;
  const botY = topY + 90 + approach * 260;
  const cxTop = w / 2 - plane.x * 0.45;
  const cxBot = w / 2 - plane.x * 1.1;
  ctx.fillStyle = "#3c4248";
  ctx.beginPath();
  ctx.moveTo(cxTop - rw * 0.22, topY);
  ctx.lineTo(cxTop + rw * 0.22, topY);
  ctx.lineTo(cxBot + rw, botY);
  ctx.lineTo(cxBot - rw, botY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 18]);
  ctx.beginPath();
  ctx.moveTo(cxTop, topY);
  ctx.lineTo(cxBot, botY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Threshold bars and edge lights.
  ctx.fillStyle = "#ffffff";
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(cxTop + i * rw * 0.09 - 3, topY + 6, 6, 16 + approach * 22);
  }
  ctx.fillStyle = PALETTE.lamp;
  for (let i = 0; i < 6; i++) {
    const p = i / 5;
    const y = topY + (botY - topY) * p;
    const half = rw * (0.22 + 0.78 * p);
    const cx = cxTop + (cxBot - cxTop) * p;
    ctx.beginPath();
    ctx.arc(cx - half - 6, y, 3 + approach * 3, 0, 7);
    ctx.arc(cx + half + 6, y, 3 + approach * 3, 0, 7);
    ctx.fill();
  }
  if (label) {
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${15 + approach * 16}px system-ui`;
    ctx.textAlign = "center";
    ctx.fillText(label, cxTop, topY - 14);
  }
}
