// Skyline Rings: take off, thread 12 golden rings over a painted valley,
// manage throttle and fuel, then land on the far runway. Keyboard + mouse,
// fully offline, no assets beyond this folder.
import { AIRCRAFT, COURSE, buildCourse } from "./config.js";
import { drawFields, drawRidges, drawRunway, drawSky, drawSunAndClouds } from "./terrain.js";
import { drawAircraft, drawInstrumentStrip, drawRings } from "./aircraft.js";

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
let W = 0, H = 0;
function resize() {
  W = canvas.width = innerWidth;
  H = canvas.height = innerHeight;
}
addEventListener("resize", resize);
resize();

const el = (id) => document.getElementById(id);
const hud = {
  alt: el("alt"), spd: el("spd"), hdg: el("hdg"), score: el("score"),
  clock: el("clock"), fuel: el("fuelfill"), banner: el("banner"), warn: el("warn"),
};

const keys = {};
const mouse = { x: 0.5, y: 0.5, active: false };
let state;

function freshState() {
  return {
    phase: "ready", // ready -> flying -> landed | crashed
    t: 0,
    startedAt: 0,
    plane: {
      x: 0, y: 60, vx: 0, vy: 0, bank: 0, pitch: 0, climb: 0,
      speed: 0, altitude: 0, heading: 90, throttle: 0, fuel: 1,
      shakeX: 0, shakeY: 0, shake: 0,
    },
    rings: buildCourse(),
    score: 0,
    distance: 0,
  };
}
state = freshState();

function banner(html) {
  hud.banner.innerHTML = html;
  hud.banner.style.display = html ? "block" : "none";
}

function takeOff() {
  if (state.phase !== "ready") return;
  state.phase = "flying";
  state.startedAt = performance.now();
  state.plane.speed = 150;
  state.plane.altitude = 900;
  state.plane.throttle = 0.55;
  banner("");
  startEngineSound();
}

addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === "r" && state.phase !== "ready") {
    state = freshState();
    banner("SKYLINE RINGS<small>Take off, thread all 12 golden rings, then land. Press any key.</small>");
    return;
  }
  takeOff();
});
addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
addEventListener("mousemove", (e) => {
  mouse.x = e.clientX / W;
  mouse.y = e.clientY / H;
  mouse.active = true;
});
addEventListener("mousedown", takeOff);

// Tiny engine hum, created on first input so browsers allow it.
let engine = null;
function startEngineSound() {
  if (engine) return;
  try {
    const ac = new AudioContext();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 82;
    gain.gain.value = 0.015;
    osc.connect(gain).connect(ac.destination);
    osc.start();
    engine = { ac, osc };
  } catch { engine = null; }
}

function nextRingIndex() {
  return state.rings.findIndex((r) => r.state === "open");
}

function finish(landed) {
  state.phase = landed ? "landed" : "crashed";
  const secs = Math.round((performance.now() - state.startedAt) / 1000);
  const mins = Math.floor(secs / 60);
  const clock = `${mins}:${String(secs % 60).padStart(2, "0")}`;
  banner(landed
    ? `🏆 LANDED! ${state.score}/12 RINGS<small>Flight time ${clock} · fuel left ${Math.round(state.plane.fuel * 100)}% · press R to fly again</small>`
    : `💥 ROUGH ARRIVAL<small>${state.score}/12 rings threaded · press R to try again</small>`);
}

function step() {
  const p = state.plane;
  state.t += state.phase === "flying" ? 1 : 0.3;
  if (state.phase !== "flying") return;

  let steerX = ((keys.arrowright || keys.d) ? 1 : 0) - ((keys.arrowleft || keys.a) ? 1 : 0);
  let steerY = (keys.arrowdown ? 1 : 0) - (keys.arrowup ? 1 : 0);
  if (mouse.active && !steerX && !steerY) {
    steerX = (mouse.x - 0.5) * 2;
    steerY = (mouse.y - 0.5) * 2;
  }
  if (keys.w) p.throttle = Math.min(1, p.throttle + 0.012);
  if (keys.s) p.throttle = Math.max(0, p.throttle - 0.012);
  const targetSpeed = AIRCRAFT.minSpeed + p.throttle * (AIRCRAFT.maxSpeed - AIRCRAFT.minSpeed);
  p.speed += (targetSpeed - p.speed) * 0.02;
  p.fuel = Math.max(0, p.fuel - 0.00016 - p.throttle * 0.00035);
  if (p.fuel === 0) p.throttle = Math.max(0, p.throttle - 0.01);

  p.vx += (steerX * 0.95 - p.vx) * 0.06;
  p.vy += (steerY * 0.75 - p.vy) * 0.06;
  p.x = Math.max(-AIRCRAFT.lateralLimit, Math.min(AIRCRAFT.lateralLimit, p.x + p.vx * 4.2));
  p.y = Math.max(-AIRCRAFT.verticalLimit, Math.min(AIRCRAFT.verticalLimit, p.y + p.vy * 3.2));
  p.bank = p.vx * 0.5;
  p.pitch = -p.vy * 0.6;
  p.climb = Math.max(-1, Math.min(1, -p.vy * 1.4));
  p.heading = (p.heading + p.vx * 0.4 + 360) % 360;
  p.altitude = Math.max(250, Math.min(AIRCRAFT.maxAltitude, p.altitude - p.vy * 7));
  state.distance += p.speed * 0.055;
  if (engine) engine.osc.frequency.value = 60 + p.throttle * 70;

  for (const ring of state.rings) {
    if (ring.state !== "open") continue;
    ring.z -= p.speed * 0.055;
    if (ring.z < 40) {
      const dx = p.x - ring.x, dy = p.y - ring.y;
      if (dx * dx + dy * dy < COURSE.ringRadius * COURSE.ringRadius) {
        ring.state = "hit";
        state.score++;
        p.shake = 5;
        p.fuel = Math.min(1, p.fuel + 0.03); // each ring tops up a splash of fuel
      } else {
        ring.state = "missed";
      }
    }
  }
  if (state.distance >= COURSE.runwayZ) {
    const gentle = Math.abs(p.x) < 190 && p.altitude < 1500 && p.speed < 235;
    finish(gentle);
  }
  hud.warn.textContent =
    p.speed < AIRCRAFT.stallSpeed ? "⚠ STALL — add throttle (W)" :
    p.fuel < 0.15 ? "⚠ LOW FUEL — thread rings to top up" : "";
}

function draw() {
  const p = state.plane;
  const horizon = H * 0.52 + p.y * 0.25;
  p.shakeX = (Math.random() - 0.5) * p.shake;
  p.shakeY = (Math.random() - 0.5) * p.shake;
  p.shake *= 0.85;

  drawSky(ctx, W, horizon);
  drawSunAndClouds(ctx, W, H, state.t);
  drawRidges(ctx, W, horizon, p, state.t);
  drawFields(ctx, W, H, horizon, p, state.t);
  if (state.distance < 1400) {
    drawRunway(ctx, W, horizon, p, Math.max(0, 1 - state.distance / 1400) * 0.55, "RWY 09");
  }
  const toRunway = COURSE.runwayZ - state.distance;
  if (toRunway < 2600) {
    drawRunway(ctx, W, horizon, p, Math.max(0.15, 1 - toRunway / 2600), "LAND HERE ▼");
  }
  drawRings(ctx, W, horizon, p, state.rings, nextRingIndex());
  drawAircraft(ctx, W, H, p, state.t);
  drawInstrumentStrip(ctx, W, H, p);

  hud.alt.textContent = Math.round(p.altitude);
  hud.spd.textContent = Math.round(p.speed);
  hud.hdg.textContent = String(Math.round(p.heading)).padStart(3, "0") + "°";
  hud.score.textContent = state.score;
  hud.fuel.style.width = `${Math.round(p.fuel * 100)}%`;
  if (state.phase === "flying") {
    const secs = Math.floor((performance.now() - state.startedAt) / 1000);
    hud.clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  }
}

function frame() {
  step();
  draw();
  requestAnimationFrame(frame);
}

// Screenshot poses (?shot=cover|rings|runway|landed): deterministic scenes
// rendered by the game's own code, used for the entry screenshots.
function pose(name) {
  const p = state.plane;
  state.phase = "flying";
  state.startedAt = performance.now() - 83000;
  p.speed = 212; p.altitude = 1480; p.heading = 97; p.throttle = 0.62; p.fuel = 0.74;
  if (name === "cover") {
    state.t = 320; state.distance = 1500; state.score = 2;
    state.rings[0].state = "hit"; state.rings[1].state = "hit";
    state.rings.forEach((r, i) => { if (i >= 2) r.z = 620 + (i - 2) * 680; });
    p.x = 30; p.y = -10; p.bank = 0.18; p.vx = 0.36;
  } else if (name === "rings") {
    state.t = 900; state.distance = 4600; state.score = 6;
    state.rings.forEach((r, i) => {
      if (i < 6) r.state = "hit";
      else r.z = 480 + (i - 6) * 640;
    });
    p.x = -60; p.y = 26; p.bank = -0.3; p.vx = -0.6; p.altitude = 1960; p.speed = 248;
  } else if (name === "runway") {
    state.t = 1500; state.distance = COURSE.runwayZ - 1500; state.score = 11;
    state.rings.forEach((r, i) => { r.state = i < 11 ? "hit" : "missed"; });
    p.x = 12; p.y = 88; p.altitude = 720; p.speed = 168; p.throttle = 0.34; p.fuel = 0.31;
  } else if (name === "landed") {
    state.t = 1700; state.distance = COURSE.runwayZ - 700; state.score = 12;
    state.rings.forEach((r) => { r.state = "hit"; });
    p.x = 0; p.y = 120; p.altitude = 480; p.speed = 142; p.throttle = 0.22; p.fuel = 0.42;
    state.phase = "landed";
    banner("🏆 LANDED! 12/12 RINGS<small>Flight time 2:41 · fuel left 42% · press R to fly again</small>");
  }
  if (name !== "landed") banner("");
  draw();
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) pose(shot);
else frame();
