// player.js — the warden: movement, health, hunger, and the pack they carry.

export const PLAYER_SPEED = 215; // px per second
export const GATHER_RANGE = 78;
export const ATTACK_RANGE = 84;

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0,
    facing: 1, // 1 = right, -1 = left
    walkPhase: 0, moving: false,
    hp: 100, maxHp: 100,
    hunger: 100, maxHunger: 100,
    swing: 0, // attack/gather animation timer
    swingTarget: null,
    hurtFlash: 0,
    inventory: { wood: 0, stone: 0, berry: 0, flint: 0, torch: 0, spear: 0 },
    cooked: 0, // roasted berries, the good food
    alive: true,
  };
}

export function addItem(player, kind, n = 1) {
  if (kind === 'cooked') { player.cooked += n; return; }
  player.inventory[kind] = (player.inventory[kind] || 0) + n;
}

export function countItem(player, kind) {
  return kind === 'cooked' ? player.cooked : (player.inventory[kind] || 0);
}

export function takeItem(player, kind, n = 1) {
  if (countItem(player, kind) < n) return false;
  if (kind === 'cooked') player.cooked -= n;
  else player.inventory[kind] -= n;
  return true;
}

export function movePlayer(player, input, dt, world) {
  let dx = 0, dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;
  const len = Math.hypot(dx, dy);
  player.moving = len > 0;
  if (len > 0) {
    dx /= len; dy /= len;
    player.facing = dx !== 0 ? Math.sign(dx) : player.facing;
    player.walkPhase += dt * 11;
  }
  const speed = PLAYER_SPEED * (input.sprint ? 1.35 : 1);
  const nx = player.x + dx * speed * dt;
  const ny = player.y + dy * speed * dt;
  // The pond is not walkable; the vale's edge is a fence of old trees.
  const tileX = Math.floor(nx / 48), tileY = Math.floor(ny / 48);
  const blocked = tileX < 1 || tileY < 1 || tileX >= 63 || tileY >= 63
    || (world && worldPondAt(world, tileX, tileY));
  if (!blocked) { player.x = nx; player.y = ny; }
  else {
    // Slide along one axis when the other is blocked.
    const tx2 = Math.floor(nx / 48);
    if (!(tx2 < 1 || tx2 >= 63 || (world && worldPondAt(world, tx2, Math.floor(player.y / 48))))) player.x = nx;
    const ty2 = Math.floor(ny / 48);
    if (!(ty2 < 1 || ty2 >= 63 || (world && worldPondAt(world, Math.floor(player.x / 48), ty2)))) player.y = ny;
  }
  if (player.swing > 0) player.swing -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
}

function worldPondAt(world, tx, ty) {
  const dx = (tx - world.pond.x) / world.pond.rx;
  const dy = (ty - world.pond.y) / world.pond.ry;
  return dx * dx + dy * dy < 1;
}

export function drainHunger(player, dt) {
  player.hunger = Math.max(0, player.hunger - dt * 0.55);
  if (player.hunger <= 0) {
    player.hp = Math.max(0, player.hp - dt * 2.2); // starving hurts
    if (player.hp <= 0) player.alive = false;
  }
}

export function healPlayer(player, amount) {
  player.hp = Math.min(player.maxHp, player.hp + amount);
}

export function hurtPlayer(player, amount) {
  player.hp = Math.max(0, player.hp - amount);
  player.hurtFlash = 0.35;
  if (player.hp <= 0) player.alive = false;
}

export function eatBerry(player) {
  if (player.cooked > 0) {
    player.cooked -= 1;
    player.hunger = Math.min(player.maxHunger, player.hunger + 42);
    healPlayer(player, 10);
    return 'roasted';
  }
  if (player.inventory.berry > 0) {
    player.inventory.berry -= 1;
    player.hunger = Math.min(player.maxHunger, player.hunger + 22);
    return 'berry';
  }
  return null;
}
