// Skyline Rings tuning: course layout, aircraft limits and palette in one place.

export const COURSE = {
  ringCount: 12,
  firstRingZ: 1100,
  ringSpacing: 680,
  ringRadius: 150,
  runwayZ: 9800,
};

export const AIRCRAFT = {
  minSpeed: 70,
  maxSpeed: 330,
  stallSpeed: 95,
  maxAltitude: 3400,
  lateralLimit: 460,
  verticalLimit: 240,
};

export const PALETTE = {
  skyTop: "#2b74c9",
  skyMid: "#8ec9ef",
  skyLow: "#e3f2ff",
  sun: "#fff3b0",
  ridgeFar: "#7fa8c9",
  ridgeNear: "#4e7d68",
  fieldNear: "#2e6b35",
  fieldFar: "#74b364",
  river: "#7fd4ff",
  ring: "#ffb703",
  fuselage: "#264653",
  wing: "#e63946",
  canopy: "#a8dadc",
  lamp: "#ffd166",
};

/** Deterministic ring course: a gentle S-curve the player can always reach. */
export function buildCourse() {
  const rings = [];
  for (let i = 0; i < COURSE.ringCount; i++) {
    rings.push({
      z: COURSE.firstRingZ + i * COURSE.ringSpacing,
      x: Math.sin(i * 2.1) * 270,
      y: Math.cos(i * 1.6) * 105,
      state: "open",
    });
  }
  return rings;
}
