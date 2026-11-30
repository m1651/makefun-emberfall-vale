// creatures.js — the things that share the vale: shy deer by day, shade-wolves by night.

export function createCreature(kind, x, y) {
  if (kind === 'wolf') {
    return { kind, x, y, hp: 30, maxHp: 30, speed: 132, radius: 20, state: 'stalk', biteTimer: 0, flash: 0, wanderA: Math.random() * Math.PI * 2 };
  }
  if (kind === 'deer') {
    return { kind, x, y, hp: 10, maxHp: 10, speed: 95, radius: 16, state: 'graze', biteTimer: 0, flash: 0, wanderA: Math.random() * Math.PI * 2, grazeTimer: 2 + Math.random() * 3 };
  }
  return { kind: 'rabbit', x, y, hp: 5, maxHp: 5, speed: 150, radius: 11, state: 'graze', biteTimer: 0, flash: 0, wanderA: Math.random() * Math.PI * 2, grazeTimer: 1 + Math.random() * 2 };
}

export function spawnNightPack(world, player, count) {
  const pack = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 520 + Math.random() * 220;
    pack.push(createCreature('wolf', player.x + Math.cos(a) * d, player.y + Math.sin(a) * d));
  }
  return pack;
}

export function spawnDayHerd(world, count) {
  const herd = [];
  const kinds = ['deer', 'deer', 'rabbit', 'rabbit', 'rabbit'];
  for (let i = 0; i < count; i++) {
    const x = (6 + Math.random() * 52) * 48;
    const y = (6 + Math.random() * 52) * 48;
    herd.push(createCreature(kinds[i % kinds.length], x, y));
  }
  return herd;
}

function nearestFire(fires, x, y) {
  let best = Infinity;
  for (const f of fires) best = Math.min(best, Math.hypot(f.x - x, f.y - y));
  return best;
}

export function updateCreature(c, dt, player, fires, hasTorch, onBite) {
  c.flash = Math.max(0, c.flash - dt);
  const dx = player.x - c.x, dy = player.y - c.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (c.kind === 'wolf') {
    c.biteTimer -= dt;
    const fireDist = nearestFire(fires, c.x, c.y);
    const scared = fireDist < 190 || (hasTorch && dist < 150);
    if (scared) {
      // Wolves fear fire: they circle at a distance and snarl.
      c.state = 'wary';
      const away = Math.atan2(c.y - player.y, c.x - player.x);
      c.x += Math.cos(away) * c.speed * 0.7 * dt;
      c.y += Math.sin(away) * c.speed * 0.7 * dt;
      return;
    }
    c.state = dist < 420 ? 'hunt' : 'stalk';
    if (c.state === 'hunt') {
      c.x += (dx / dist) * c.speed * dt;
      c.y += (dy / dist) * c.speed * dt;
      if (dist < 46 && c.biteTimer <= 0) {
        c.biteTimer = 1.1;
        onBite(9 + Math.floor(Math.random() * 5));
      }
    } else {
      c.wanderA += (Math.random() - 0.5) * dt * 2;
      c.x += Math.cos(c.wanderA) * c.speed * 0.45 * dt;
      c.y += Math.sin(c.wanderA) * c.speed * 0.45 * dt;
    }
  } else {
    // Deer and rabbits graze, and bolt when the warden comes close.
    c.grazeTimer -= dt;
    if (dist < 130) {
      c.state = 'flee';
      c.x -= (dx / dist) * c.speed * dt;
      c.y -= (dy / dist) * c.speed * dt;
    } else if (c.grazeTimer <= 0) {
      c.state = 'graze';
      c.wanderA = Math.random() * Math.PI * 2;
      c.grazeTimer = 2 + Math.random() * 4;
      c.x += Math.cos(c.wanderA) * c.speed * 0.25 * dt;
      c.y += Math.sin(c.wanderA) * c.speed * 0.25 * dt;
    }
    if (c.state === 'flee' && dist > 320) c.state = 'graze';
  }
  // Keep creatures inside the vale.
  c.x = Math.max(60, Math.min(64 * 48 - 60, c.x));
  c.y = Math.max(60, Math.min(64 * 48 - 60, c.y));
}

export function hurtCreature(c, dmg) {
  c.hp -= dmg;
  c.flash = 0.18;
  return c.hp <= 0;
}
