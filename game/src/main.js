// main.js — Emberfall Vale: the game loop, gathering, fighting, crafting and the night.

import { createWorld, createClock, updateClock, isNight, TILE, WORLD_W, WORLD_H, RESOURCE_KINDS } from './world.js';
import { createPlayer, movePlayer, drainHunger, healPlayer, hurtPlayer, eatBerry, addItem, countItem, GATHER_RANGE, ATTACK_RANGE } from './player.js';
import { createCreature, spawnNightPack, spawnDayHerd, updateCreature, hurtCreature } from './creatures.js';
import { RECIPES, canCraft, craft, createFire, createPalisade } from './crafting.js';
import { createInput, takePressed } from './input.js';
import { createAudio } from './audio.js';
import { drawGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const scene = params.get('scene'); // debug scenes for screenshots: day | night | craft

const audio = createAudio();
const input = createInput(canvas);

const game = {
  world: createWorld(20261130),
  clock: createClock(0.08),
  player: null,
  creatures: [],
  structures: [],
  messages: [],
  time: 0,
  state: 'title', // title | playing | over
  started: false,
  craftOpen: false,
  score: 0,
  wolvesRepelled: 0,
  wolvesSlain: 0,
  nightSpawned: false,
  wasNight: false,
  cam: { x: 0, y: 0, w: 1280, h: 720 },
};

function resetGame() {
  game.world = createWorld(20261130);
  game.clock = createClock(0.08);
  game.player = createPlayer(WORLD_W * TILE / 2, WORLD_H * TILE / 2);
  game.creatures = spawnDayHerd(game.world, 5);
  game.structures = [];
  game.messages = [];
  game.score = 0;
  game.wolvesRepelled = 0;
  game.wolvesSlain = 0;
  game.nightSpawned = false;
  game.wasNight = false;
  game.craftOpen = false;
  game.state = 'playing';
  say('The vale wakes. Gather wood, stone and berries before dark.');
}

function say(text) {
  game.messages.push({ text, t: game.time });
  if (game.messages.length > 8) game.messages.shift();
}

function fireNearby() {
  return game.structures.some((s) => s.kind === 'fire' && Math.hypot(s.x - game.player.x, s.y - game.player.y) < 260);
}

function nearestResource() {
  const p = game.player;
  let best = null, bestD = GATHER_RANGE + 60;
  for (const r of game.world.resources) {
    const cx = r.x * TILE + TILE / 2, cy = r.y * TILE + TILE / 2;
    const d = Math.hypot(cx - p.x, cy - p.y);
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}

function nearestWolf() {
  const p = game.player;
  let best = null, bestD = ATTACK_RANGE + 40;
  for (const c of game.creatures) {
    if (c.kind !== 'wolf') continue;
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestD) { best = c; bestD = d; }
  }
  return best;
}

function swing() {
  const p = game.player;
  if (p.swing > 0 || game.state !== 'playing') return;
  p.swing = 0.28;
  const dmg = p.inventory.spear > 0 ? 16 : 8;
  const wolf = nearestWolf();
  if (wolf) {
    const dead = hurtCreature(wolf, dmg);
    audio.chop();
    if (dead) {
      game.creatures.splice(game.creatures.indexOf(wolf), 1);
      game.wolvesSlain += 1;
      game.wolvesRepelled += 1;
      game.score += 25;
      say('A shade-wolf falls. +25');
      audio.wolfDie();
    } else {
      say('You strike the wolf!');
    }
    return;
  }
  const res = nearestResource();
  if (res) {
    res.hp -= 1;
    audio.chop();
    if (res.hp <= 0) {
      const kind = RESOURCE_KINDS[res.kind];
      addItem(p, kind.yields, kind.amount);
      game.score += 2;
      game.world.resources.splice(game.world.resources.indexOf(res), 1);
      say(`+${kind.amount} ${kind.yields === 'berry' ? 'berries' : kind.yields}`);
      audio.pickup();
      // A felled pine sometimes drops a flint shard with it.
      if (res.kind === 'pine' && Math.random() < 0.25) { addItem(p, 'flint', 1); say('+1 flint'); }
    }
    return;
  }
  audio.chop(); // a swing at the air still makes a sound
}

function tryCraft(index) {
  const recipe = RECIPES[index];
  if (!recipe) return;
  const p = game.player;
  if (!canCraft(p, recipe, fireNearby())) {
    say(recipe.needsFire && !fireNearby() ? 'You need a burning campfire for that.' : `Not enough: ${recipe.name}`);
    return;
  }
  const made = craft(p, recipe);
  audio.craft();
  if (made === 'fire') {
    const a = Math.random() * Math.PI * 2;
    game.structures.push(createFire(p.x + Math.cos(a) * 70, p.y + Math.sin(a) * 70));
    say('The campfire catches. Its light will hold the wolves back.');
  } else if (made === 'palisade') {
    const a = Math.random() * Math.PI * 2;
    game.structures.push(createPalisade(p.x + Math.cos(a) * 70, p.y + Math.sin(a) * 70));
    say('Palisade raised. Wolves cannot pass it.');
  } else if (made === 'cooked') {
    say('Berries roasted — filling, and they mend you.');
  } else {
    say(`${recipe.name} crafted.`);
  }
  game.score += 5;
}

function update(dt) {
  game.time += dt;
  if (game.state !== 'playing') return;
  const p = game.player;

  updateClock(game.clock, dt);
  movePlayer(p, input, dt, game.world);
  drainHunger(p, dt);

  // Day breaks: the pack melts away, the herd returns, the warden breathes.
  const night = isNight(game.clock);
  if (night && !game.wasNight) {
    const count = 2 + Math.min(3, game.clock.day);
    game.creatures.push(...spawnNightPack(game.world, p, count));
    say('Night falls. Howls rise from the pines…');
    audio.howl();
    game.nightSpawned = true;
  }
  if (!night && game.wasNight) {
    const before = game.creatures.filter((c) => c.kind === 'wolf').length;
    game.creatures = game.creatures.filter((c) => c.kind !== 'wolf');
    game.wolvesRepelled += before;
    game.score += 15 + before * 5;
    game.creatures.push(...spawnDayHerd(game.world, 3));
    say(`Dawn. You survived the night. +${15 + before * 5}`);
    audio.dawn();
    healPlayer(p, 12);
  }
  game.wasNight = night;

  // A campfire's warmth slowly mends the warden who stays near it.
  if (fireNearby() && p.hp < p.maxHp) healPlayer(p, dt * 1.6);

  const hasTorch = p.inventory.torch > 0;
  for (const c of [...game.creatures]) {
    updateCreature(c, dt, p, game.structures.filter((s) => s.kind === 'fire'), hasTorch, (dmg) => {
      hurtPlayer(p, dmg);
      audio.hurt();
      say(`A wolf bites you! -${dmg} health`);
    });
  }

  // Hunger well fed is a quiet kind of healing.
  if (p.hunger > 70 && p.hp < p.maxHp) healPlayer(p, dt * 0.5);

  if (!p.alive) {
    game.state = 'over';
    audio.gameOver();
  }

  // Camera: keep the warden centered, but show the danger before it arrives.
  const leadX = input.right ? 60 : input.left ? -60 : 0;
  const leadY = input.down ? 40 : input.up ? -40 : 0;
  const tx = Math.max(0, Math.min(WORLD_W * TILE - game.cam.w, p.x - game.cam.w / 2 + leadX));
  const ty = Math.max(0, Math.min(WORLD_H * TILE - game.cam.h, p.y - game.cam.h / 2 + leadY));
  game.cam.x += (tx - game.cam.x) * Math.min(1, dt * 5);
  game.cam.y += (ty - game.cam.y) * Math.min(1, dt * 5);
}

function handleKeys() {
  if (takePressed(input, 'KeyC')) {
    if (game.state === 'playing') { game.craftOpen = !game.craftOpen; audio.unlock(); }
  }
  if (takePressed(input, 'KeyE') && game.state === 'playing') {
    const ate = eatBerry(game.player);
    if (ate) { audio.eat(); say(ate === 'roasted' ? 'Roasted berries — warm and filling.' : 'You eat a handful of berries.'); }
    else say('Nothing to eat. Gather berries first.');
  }
  if (takePressed(input, 'Space') && game.state === 'playing') swing();
  if (takePressed(input, 'KeyR') && game.state === 'over') resetGame();
  if (game.craftOpen) {
    for (let i = 0; i < 5; i++) {
      if (takePressed(input, `Digit${i + 1}`)) tryCraft(i);
    }
  }
  // Clicking a recipe in the open panel crafts it.
  if (game.craftOpen && input.clicked) {
    const W = canvas.width, H = canvas.height;
    const panelW = 520, panelH = 64 + RECIPES.length * 56;
    const px = (W - panelW) / 2, py = (H - panelH) / 2 - 20;
    const mx = input.mouseX, my = input.mouseY;
    for (let i = 0; i < RECIPES.length; i++) {
      const ry = py + 62 + i * 56;
      if (mx >= px + 14 && mx <= px + panelW - 14 && my >= ry && my <= ry + 48) tryCraft(i);
    }
  }
  if (input.clicked && game.state === 'playing' && !game.craftOpen) swing();
  if (input.clicked && game.state === 'title') {
    game.started = true;
    resetGame();
    audio.unlock();
  }
  input.clicked = false;
  input.pressedKeys.clear();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  update(dt);
  drawGame(ctx, game, game.cam);
  requestAnimationFrame(frame);
}

// ---- staged scenes for screenshots: the same game, a chosen moment. ----
function stageScene() {
  if (!scene) return;
  game.started = true;
  resetGame();
  const p = game.player;
  // Put the warden in a clearing thick with pines, rocks and berries.
  p.x = 32 * TILE; p.y = 30 * TILE;
  const near = (kind, dx, dy) => {
    const r = game.world.resources.find((r) => r.kind === kind && Math.hypot(r.x * TILE - p.x, r.y * TILE - p.y) > 150);
    if (r) { r.x = Math.floor((p.x + dx) / TILE); r.y = Math.floor((p.y + dy) / TILE); }
  };
  near('pine', -160, -120); near('pine', 190, -90); near('pine', -220, 90);
  near('rock', 150, 140); near('berry', -120, 160); near('berry', 210, 60);
  if (scene === 'day') {
    game.clock.t = 0.30; // late morning, full light
    p.inventory.wood = 6; p.inventory.stone = 4; p.inventory.berry = 3;
    game.creatures.push(createCreature('deer', p.x + 260, p.y - 120));
    game.creatures.push(createCreature('rabbit', p.x - 280, p.y + 60));
    say('Pine, stone, berries — gather while the sun lasts.');
  } else if (scene === 'night') {
    game.clock.t = 0.78; // deep night
    game.wasNight = true;
    p.inventory.wood = 8; p.inventory.stone = 5; p.inventory.torch = 1;
    game.structures.push(createFire(p.x - 90, p.y + 70));
    game.creatures.push(...spawnNightPack(game.world, p, 3));
    const pack = game.creatures.slice(-3);
    pack[0].x = p.x + 300; pack[0].y = p.y - 40;   // stalking in from the right
    pack[1].x = p.x - 280; pack[1].y = p.y + 140;  // and one from the left
    pack[2].x = p.x + 120; pack[2].y = p.y - 260;  // a third, circling above
    say('Night falls. Howls rise from the pines…');
  } else if (scene === 'craft') {
    game.clock.t = 0.45; // afternoon
    p.inventory.wood = 12; p.inventory.stone = 8; p.inventory.berry = 6; p.inventory.flint = 4; p.inventory.torch = 1;
    p.cooked = 2;
    game.structures.push(createFire(p.x + 130, p.y + 90));
    game.structures.push(createPalisade(p.x - 150, p.y + 40));
    game.craftOpen = true;
    say('The fire is lit. Craft what the night will demand.');
  }
  game.cam.x = Math.max(0, Math.min(WORLD_W * TILE - 1280, p.x - 640));
  game.cam.y = Math.max(0, Math.min(WORLD_H * TILE - 720, p.y - 360));
}

resetGame();
game.state = scene ? 'playing' : 'title';
if (scene) stageScene();
requestAnimationFrame(frame);
