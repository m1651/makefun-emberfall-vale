// world.js — the vale itself: terrain, resources, the day/night clock and weather.

export const TILE = 48;
export const WORLD_W = 64;
export const WORLD_H = 64;

// Small deterministic RNG so every visit to the vale grows the same woods.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RESOURCE_KINDS = {
  pine:   { name: 'Pine',    yields: 'wood',   amount: 3, color: '#2f6b34', hp: 3 },
  rock:   { name: 'Rock',    yields: 'stone',  amount: 3, color: '#8a8f98', hp: 3 },
  berry:  { name: 'Berries', yields: 'berry',  amount: 2, color: '#b83a5e', hp: 1 },
  flint:  { name: 'Flint',   yields: 'flint',  amount: 1, color: '#5c5a66', hp: 2 },
};

export function createWorld(seed = 20261130) {
  const rand = mulberry32(seed);
  const tiles = [];
  for (let y = 0; y < WORLD_H; y++) {
    const row = [];
    for (let x = 0; x < WORLD_W; x++) {
      const n = rand();
      let kind = 'grass';
      if (n < 0.06) kind = 'meadow';
      else if (n < 0.09) kind = 'dirt';
      row.push({ kind, shade: rand() });
    }
    tiles.push(row);
  }
  // A still pond in the north-west, good to look at, bad to walk through.
  const pond = { x: 9, y: 8, rx: 6, ry: 4 };
  const resources = [];
  const place = (kind, count, margin) => {
    let put = 0, guard = 0;
    while (put < count && guard++ < 4000) {
      const x = margin + Math.floor(rand() * (WORLD_W - margin * 2));
      const y = margin + Math.floor(rand() * (WORLD_H - margin * 2));
      const dx = (x - pond.x) / pond.rx, dy = (y - pond.y) / pond.ry;
      if (dx * dx + dy * dy < 1.6) continue; // keep the pond clear
      if (resources.some((r) => Math.abs(r.x - x) < 2 && Math.abs(r.y - y) < 2)) continue;
      resources.push({ kind, x, y, hp: RESOURCE_KINDS[kind].hp, maxHp: RESOURCE_KINDS[kind].hp, sway: rand() * Math.PI * 2 });
      put++;
    }
  };
  place('pine', 90, 2);
  place('rock', 42, 2);
  place('berry', 36, 2);
  place('flint', 18, 3);
  return { tiles, resources, pond, rand };
}

export function resourceAt(world, tx, ty) {
  return world.resources.find((r) => r.x === tx && r.y === ty) || null;
}

export function isPond(world, tx, ty) {
  const dx = (tx - world.pond.x) / world.pond.rx;
  const dy = (ty - world.pond.y) / world.pond.ry;
  return dx * dx + dy * dy < 1;
}

// ---- the day/night clock: one full day lasts DAY_LENGTH seconds. ----
export const DAY_LENGTH = 150;
export const NIGHT_START = 0.62; // fraction of the day when dusk falls

export function createClock(startFraction = 0.08) {
  return { t: startFraction, day: 1, rain: 0, rainTimer: 18 + Math.random() * 20 };
}

export function clockPhase(clock) {
  return clock.t; // 0..1, 0 = dawn
}

export function isNight(clock) {
  return clock.t >= NIGHT_START || clock.t < 0.04;
}

export function daylight(clock) {
  // 1 at noon, 0 in deep night; smooth at dawn and dusk.
  const t = clock.t;
  if (t < 0.04) return 0.12 + (t / 0.04) * 0.25;
  if (t < 0.10) return 0.37 + ((t - 0.04) / 0.06) * 0.63;
  if (t < 0.55) return 1;
  if (t < NIGHT_START) return 1 - ((t - 0.55) / (NIGHT_START - 0.55)) * 0.75;
  if (t < 0.72) return 0.25 - ((t - NIGHT_START) / 0.10) * 0.20;
  if (t < 0.96) return 0.05;
  return 0.05 + ((t - 0.96) / 0.04) * 0.07;
}

export function updateClock(clock, dt) {
  clock.t += dt / DAY_LENGTH;
  if (clock.t >= 1) { clock.t -= 1; clock.day += 1; }
  clock.rainTimer -= dt;
  if (clock.rainTimer <= 0) {
    clock.rain = clock.rain > 0 ? 0 : 1; // rain comes and goes
    clock.rainTimer = clock.rain > 0 ? 14 + Math.random() * 16 : 22 + Math.random() * 30;
  }
}

export function clockLabel(clock) {
  const hours = Math.floor(clock.t * 24);
  const mins = Math.floor((clock.t * 24 - hours) * 60);
  const hh = String(hours).padStart(2, '0');
  const mm = String(mins).padStart(2, '0');
  const phase = isNight(clock) ? 'Night' : clock.t < 0.55 ? 'Day' : 'Dusk';
  return `Day ${clock.day} · ${hh}:${mm} · ${phase}`;
}
