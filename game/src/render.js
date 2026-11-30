// render.js — everything the eye sees: the vale, its creatures, the firelight, and the HUD.

import { TILE, isNight, daylight, clockLabel, RESOURCE_KINDS } from './world.js';
import { RECIPES, canCraft } from './crafting.js';
import { countItem } from './player.js';

const ITEM_LABEL = { wood: 'Wood', stone: 'Stone', berry: 'Berry', flint: 'Flint', torch: 'Torch', spear: 'Spear' };
const ITEM_COLOR = { wood: '#a4713b', stone: '#9aa0ab', berry: '#d14b6e', flint: '#7d7a8c', torch: '#ff9a2a', spear: '#c8ccd4' };

export function drawGame(ctx, g, cam) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const { world, clock, player } = g;
  const light = daylight(clock);
  const night = isNight(clock);

  drawGround(ctx, world, cam, light);
  drawPond(ctx, world, cam, light, g.time);
  drawStructures(ctx, g, cam, light);
  drawResources(ctx, world, cam, light, g.time);
  drawCreatures(ctx, g, cam, light);
  drawPlayer(ctx, player, cam, light, g.time);
  drawFireGlow(ctx, g, cam);
  drawNightDarkness(ctx, W, H, g, cam, light, night);
  if (clock.rain > 0) drawRain(ctx, W, H, g.time);
  drawHud(ctx, g, W, H);
  if (g.craftOpen) drawCraftPanel(ctx, g, W, H);
  drawMessages(ctx, g, W, H);
  if (g.state === 'title') drawTitle(ctx, g, W, H);
  if (g.state === 'over') drawGameOver(ctx, g, W, H);
}

function drawGround(ctx, world, cam, light) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
  const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
  const x1 = Math.min(63, Math.ceil((cam.x + cam.w) / TILE) + 1);
  const y1 = Math.min(63, Math.ceil((cam.y + cam.h) / TILE) + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = world.tiles[y][x];
      const px = x * TILE - cam.x, py = y * TILE - cam.y;
      let base = t.kind === 'meadow' ? '#6fa055' : t.kind === 'dirt' ? '#8a6f4d' : '#5d8a48';
      const v = (t.shade - 0.5) * 14;
      ctx.fillStyle = shadeColor(base, v * light + (1 - light) * -8);
      ctx.fillRect(px, py, TILE + 1, TILE + 1);
      // Specks of grass and pebbles so the ground reads as ground.
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      const sx = (x * 31 + y * 17) % TILE, sy = (x * 13 + y * 29) % TILE;
      ctx.fillRect(px + sx, py + sy, 3, 6);
      ctx.fillRect(px + ((sx + 19) % TILE), py + ((sy + 27) % TILE), 2, 2);
    }
  }
}

function drawPond(ctx, world, cam, light, time) {
  const { x, y, rx, ry } = world.pond;
  const cx = x * TILE - cam.x, cy = y * TILE - cam.y;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * TILE, ry * TILE, 0, 0, Math.PI * 2);
  ctx.fillStyle = light > 0.5 ? '#3f7d9e' : '#1d3a52';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    const wob = Math.sin(time * 1.3 + i * 2.1) * 6;
    ctx.ellipse(cx + wob, cy + (i - 1) * 34, rx * TILE * (0.55 + i * 0.12), 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStructures(ctx, g, cam, light) {
  for (const s of g.structures) {
    const px = s.x - cam.x, py = s.y - cam.y;
    if (s.kind === 'fire') {
      const fl = 1 + Math.sin(g.time * 9 + s.flicker) * 0.12;
      ctx.fillStyle = '#5a4632';
      ctx.beginPath(); ctx.ellipse(px, py + 12, 34, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a5a38';
      ctx.fillRect(px - 26, py + 4, 52, 8);
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath();
      ctx.moveTo(px - 14 * fl, py + 4); ctx.quadraticCurveTo(px - 18 * fl, py - 26 * fl, px, py - 40 * fl);
      ctx.quadraticCurveTo(px + 18 * fl, py - 26 * fl, px + 14 * fl, py + 4); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(px - 7 * fl, py + 4); ctx.quadraticCurveTo(px - 9 * fl, py - 14 * fl, px, py - 24 * fl);
      ctx.quadraticCurveTo(px + 9 * fl, py - 14 * fl, px + 7 * fl, py + 4); ctx.fill();
    } else {
      // Palisade: three sharpened stakes.
      ctx.fillStyle = '#8a6a3e';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(px + i * 14 - 7, py + 16);
        ctx.lineTo(px + i * 14 - 7, py - 22);
        ctx.lineTo(px + i * 14, py - 34);
        ctx.lineTo(px + i * 14 + 7, py - 22);
        ctx.lineTo(px + i * 14 + 7, py + 16);
        ctx.fill();
      }
      ctx.fillStyle = '#6d5230';
      ctx.fillRect(px - 24, py - 8, 48, 5);
    }
  }
}

function drawResources(ctx, world, cam, light, time) {
  for (const r of world.resources) {
    const px = r.x * TILE + TILE / 2 - cam.x;
    const py = r.y * TILE + TILE / 2 - cam.y;
    if (px < -60 || py < -80 || px > cam.w + 60 || py > cam.h + 80) continue;
    const sway = Math.sin(time * 1.1 + r.sway) * 2;
    const hurt = r.hp < r.maxHp;
    if (r.kind === 'pine') {
      ctx.fillStyle = '#6d4a26';
      ctx.fillRect(px - 5, py + 2, 10, 22);
      ctx.fillStyle = hurt ? '#3d7a3a' : '#2f6b34';
      ctx.beginPath();
      ctx.moveTo(px + sway - 26, py + 6); ctx.lineTo(px + sway, py - 46); ctx.lineTo(px + sway + 26, py + 6); ctx.fill();
      ctx.fillStyle = hurt ? '#4c8a44' : '#3a7d3e';
      ctx.beginPath();
      ctx.moveTo(px + sway - 19, py - 16); ctx.lineTo(px + sway, py - 58); ctx.lineTo(px + sway + 19, py - 16); ctx.fill();
    } else if (r.kind === 'rock') {
      ctx.fillStyle = hurt ? '#7d828d' : '#8a8f98';
      ctx.beginPath();
      ctx.moveTo(px - 22, py + 14); ctx.lineTo(px - 14, py - 14); ctx.lineTo(px + 8, py - 20); ctx.lineTo(px + 22, py + 2); ctx.lineTo(px + 14, py + 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.moveTo(px - 12, py - 12); ctx.lineTo(px + 4, py - 17); ctx.lineTo(px + 10, py - 6); ctx.closePath(); ctx.fill();
    } else if (r.kind === 'berry') {
      ctx.fillStyle = '#2c5a2e';
      ctx.beginPath(); ctx.arc(px - 10, py + 4, 14, 0, Math.PI * 2); ctx.arc(px + 10, py + 2, 13, 0, Math.PI * 2); ctx.arc(px, py - 10, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d14b6e';
      for (const [bx, by] of [[-10, 0], [8, -6], [2, 8], [-2, -12], [14, 6]]) {
        ctx.beginPath(); ctx.arc(px + bx, py + by, 4, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#5c5a66';
      ctx.beginPath();
      ctx.moveTo(px - 12, py + 8); ctx.lineTo(px - 6, py - 10); ctx.lineTo(px + 8, py - 12); ctx.lineTo(px + 13, py + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#cfc9d8';
      ctx.beginPath(); ctx.moveTo(px - 4, py - 8); ctx.lineTo(px + 4, py - 10); ctx.lineTo(px + 6, py - 2); ctx.closePath(); ctx.fill();
    }
    if (hurt) {
      // Damage ticks show at a glance how close a node is to breaking.
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(px - 16, py - 66, 32, 5);
      ctx.fillStyle = '#ffd23e';
      ctx.fillRect(px - 16, py - 66, 32 * (r.hp / r.maxHp), 5);
    }
  }
}

function drawCreatures(ctx, g, cam, light) {
  for (const c of g.creatures) {
    const px = c.x - cam.x, py = c.y - cam.y;
    if (px < -60 || py < -60 || px > cam.w + 60 || py > cam.h + 60) continue;
    ctx.save();
    if (c.flash > 0) ctx.globalAlpha = 0.6;
    if (c.kind === 'wolf') {
      const dir = g.player.x >= c.x ? 1 : -1;
      ctx.fillStyle = '#3a3f4a';
      ctx.beginPath(); ctx.ellipse(px, py, 24, 13, 0, 0, Math.PI * 2); ctx.fill(); // body
      ctx.beginPath(); ctx.arc(px + dir * 22, py - 8, 11, 0, Math.PI * 2); ctx.fill(); // head
      ctx.beginPath(); // ears
      ctx.moveTo(px + dir * 16, py - 16); ctx.lineTo(px + dir * 13, py - 28); ctx.lineTo(px + dir * 22, py - 17); ctx.fill();
      ctx.moveTo(px + dir * 26, py - 16); ctx.lineTo(px + dir * 27, py - 28); ctx.lineTo(px + dir * 31, py - 16); ctx.fill();
      ctx.fillStyle = '#2c3038';
      ctx.beginPath(); ctx.moveTo(px - dir * 20, py - 2); ctx.lineTo(px - dir * 34, py - 8); ctx.lineTo(px - dir * 32, py + 4); ctx.fill(); // tail
      ctx.fillStyle = c.state === 'hunt' ? '#ff4444' : '#ffd23e';
      ctx.beginPath(); ctx.arc(px + dir * 25, py - 10, 2.6, 0, Math.PI * 2); ctx.fill(); // eye
      if (c.state === 'hunt') { // bared teeth
        ctx.fillStyle = '#fff';
        ctx.fillRect(px + dir * 28, py - 2, 6 * dir, 3);
      }
    } else if (c.kind === 'deer') {
      ctx.fillStyle = '#a8763e';
      ctx.beginPath(); ctx.ellipse(px, py, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(px - 14, py + 8, 5, 14); ctx.fillRect(px + 10, py + 8, 5, 14);
      ctx.beginPath(); ctx.arc(px + 18, py - 12, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a5226'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px + 14, py - 20); ctx.lineTo(px + 10, py - 32); ctx.moveTo(px + 20, py - 20); ctx.lineTo(px + 24, py - 32); ctx.stroke();
      ctx.fillStyle = '#1c1c1c';
      ctx.beginPath(); ctx.arc(px + 21, py - 13, 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#c9b18a';
      ctx.beginPath(); ctx.ellipse(px, py, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + 4, py - 12, 3, 8, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px - 2, py - 12, 3, 8, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c1c1c';
      ctx.beginPath(); ctx.arc(px + 9, py - 3, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    if (c.hp < c.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(px - 16, py - 40, 32, 4);
      ctx.fillStyle = '#ff5a4e';
      ctx.fillRect(px - 16, py - 40, 32 * (c.hp / c.maxHp), 4);
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, player, cam, light, time) {
  const px = player.x - cam.x, py = player.y - cam.y;
  const bob = player.moving ? Math.sin(player.walkPhase) * 3 : Math.sin(time * 2) * 1;
  const swing = player.swing > 0 ? Math.sin((0.28 - player.swing) / 0.28 * Math.PI) * 14 : 0;
  ctx.save();
  if (player.hurtFlash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(player.hurtFlash * 40);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(px, py + 20, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs
  ctx.fillStyle = '#4a3626';
  const legSwing = player.moving ? Math.sin(player.walkPhase) * 6 : 0;
  ctx.fillRect(px - 8, py + 8 + Math.max(0, legSwing), 6, 12);
  ctx.fillRect(px + 2, py + 8 + Math.max(0, -legSwing), 6, 12);
  // Body — a moss-green warden's cloak
  ctx.fillStyle = '#3f6b3a';
  ctx.beginPath();
  ctx.moveTo(px - 12, py + 12); ctx.lineTo(px - 10, py - 8 + bob); ctx.lineTo(px + 10, py - 8 + bob); ctx.lineTo(px + 12, py + 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6a3e';
  ctx.fillRect(px - 11, py + 2 + bob, 22, 4); // belt
  // Head and hood
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(px, py - 16 + bob, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e5230';
  ctx.beginPath(); ctx.arc(px, py - 18 + bob, 11, Math.PI, 0); ctx.fill();
  ctx.fillRect(px - 11, py - 20 + bob, 22, 5);
  // Eyes look the way the warden faces
  ctx.fillStyle = '#1c1c1c';
  ctx.fillRect(px + player.facing * 3 - 2, py - 17 + bob, 2.5, 3);
  ctx.fillRect(px + player.facing * 3 + 3, py - 17 + bob, 2.5, 3);
  // Arm and tool — a hatchet that swings when gathering or fighting
  const armA = player.swing > 0 ? -1.2 + swing * 0.06 : -0.4;
  ctx.strokeStyle = '#e8b98a'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(px + player.facing * 8, py - 4 + bob);
  ctx.lineTo(px + player.facing * (18 + swing), py - 10 + bob + Math.sin(armA) * 8);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + player.facing * (18 + swing), py - 10 + bob + Math.sin(armA) * 8);
  ctx.lineTo(px + player.facing * (26 + swing), py - 20 + bob + Math.sin(armA) * 10);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath(); ctx.arc(px + player.facing * (27 + swing), py - 21 + bob + Math.sin(armA) * 10, 5, 0, Math.PI * 2); ctx.fill();
  // Torch glow on the warden when one is carried
  if (player.inventory.torch > 0) {
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath(); ctx.arc(px - player.facing * 16, py - 12 + bob, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawFireGlow(ctx, g, cam) {
  // Warm radial light around every fire and torch, drawn additively over the dark.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of g.structures) {
    if (s.kind !== 'fire') continue;
    const px = s.x - cam.x, py = s.y - cam.y;
    const r = 190 + Math.sin(g.time * 7 + s.flicker) * 14;
    const grad = ctx.createRadialGradient(px, py, 10, px, py, r);
    grad.addColorStop(0, 'rgba(255,150,40,0.28)');
    grad.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
  }
  const p = g.player;
  if (p.inventory.torch > 0) {
    const px = p.x - cam.x, py = p.y - cam.y;
    const grad = ctx.createRadialGradient(px, py, 10, px, py, 130);
    grad.addColorStop(0, 'rgba(255,170,60,0.20)');
    grad.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(px - 130, py - 130, 260, 260);
  }
  ctx.restore();
}

function drawNightDarkness(ctx, W, H, g, cam, light, night) {
  if (light >= 0.98) return;
  const dark = 1 - light;
  ctx.save();
  ctx.fillStyle = `rgba(8,12,34,${(dark * 0.62).toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
  // Moon glow in the top corner at night.
  if (night) {
    ctx.fillStyle = 'rgba(240,240,210,0.9)';
    ctx.beginPath(); ctx.arc(W - 90, 66, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(200,200,180,0.9)';
    ctx.beginPath(); ctx.arc(W - 98, 60, 5, 0, Math.PI * 2); ctx.arc(W - 84, 72, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawRain(ctx, W, H, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(180,200,230,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const x = ((i * 173 + time * 420) % (W + 40)) - 20;
    const y = ((i * 97 + time * 640) % (H + 40)) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 16);
  }
  ctx.stroke();
  ctx.restore();
}

// ---- HUD: health, hunger, the clock, the pack, and what the vale says. ----
function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6); ctx.fill();
  ctx.fillStyle = '#222';
  roundRect(ctx, x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) { roundRect(ctx, x, y, Math.max(6, w * frac), h, 4); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHud(ctx, g, W, H) {
  const p = g.player;
  // Top-left: health and hunger.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4;
  bar(ctx, 16, 14, 240, 20, p.hp / p.maxHp, p.hp < 30 ? '#e0483e' : '#5cb85c', '♥ Health', `${Math.ceil(p.hp)}`);
  bar(ctx, 16, 40, 240, 20, p.hunger / p.maxHunger, p.hunger < 25 ? '#e08a3e' : '#e0a83e', '🍖 Hunger', `${Math.ceil(p.hunger)}`);
  // Top-right: the clock and the day.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, W - 236, 14, 220, 46, 8); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(clockLabel(g.clock), W - 126, 30);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(g.clock.rain > 0 ? '☂ Rain — fires burn low' : (isNight(g.clock) ? '🌙 Wolves hunt tonight' : '☀ Gather while the sun lasts'), W - 126, 50);
  // Bottom: the pack — six slots, always visible.
  const slots = [
    ['wood', p.inventory.wood], ['stone', p.inventory.stone], ['berry', p.inventory.berry],
    ['flint', p.inventory.flint], ['torch', p.inventory.torch], ['spear', p.inventory.spear],
  ];
  const slotW = 62, gap = 8;
  const totalW = slots.length * slotW + (slots.length - 1) * gap;
  let sx = (W - totalW) / 2;
  const sy = H - 64;
  slots.forEach(([kind, n], i) => {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, sx, sy, slotW, 52, 8); ctx.fill();
    ctx.fillStyle = ITEM_COLOR[kind];
    ctx.beginPath(); ctx.arc(sx + 16, sy + 16, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(String(n), sx + 30, sy + 20);
    ctx.fillStyle = '#e8dcc0';
    ctx.font = '11px Georgia, serif';
    ctx.fillText(ITEM_LABEL[kind], sx + 8, sy + 40);
    sx += slotW + gap;
  });
  // Cooked food and score, bottom-right.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, W - 210, H - 64, 194, 52, 8); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(`🍲 Roasted: ${p.cooked}`, W - 198, H - 44);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Score ${g.score} · Wolves driven off ${g.wolvesRepelled}`, W - 198, H - 24);
  // Controls reminder, bottom-left, small.
  ctx.fillStyle = 'rgba(232,220,192,0.85)';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Click / Space: gather & fight · E: eat · C: craft · Shift: run', 16, H - 18);
  ctx.restore();
}

function drawCraftPanel(ctx, g, W, H) {
  const p = g.player;
  const panelW = 520, panelH = 64 + RECIPES.length * 56;
  const px = (W - panelW) / 2, py = (H - panelH) / 2 - 20;
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,8,0.88)';
  roundRect(ctx, px, py, panelW, panelH, 12); ctx.fill();
  ctx.strokeStyle = '#8a6a3e'; ctx.lineWidth = 2;
  roundRect(ctx, px, py, panelW, panelH, 12); ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Craft — what the vale gives back', W / 2, py + 30);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('Click a recipe, or press 1–5. C closes.', W / 2, py + 50);
  const fireNearby = g.structures.some((s) => s.kind === 'fire' && Math.hypot(s.x - p.x, s.y - p.y) < 260);
  RECIPES.forEach((r, i) => {
    const ry = py + 62 + i * 56;
    const ok = canCraft(p, r, fireNearby);
    ctx.fillStyle = ok ? 'rgba(120,160,90,0.25)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, px + 14, ry, panelW - 28, 48, 8); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '20px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(r.icon, px + 26, ry + 29);
    ctx.fillStyle = ok ? '#fff' : '#9a9a9a';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(`${i + 1}. ${r.name}`, px + 56, ry + 19);
    ctx.fillStyle = ok ? '#d8e8c0' : '#8a8a8a';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(r.desc, px + 56, ry + 37);
    const cost = Object.entries(r.cost).map(([k, n]) => `${ITEM_LABEL[k]} ${countItem(p, k)}/${n}`).join(' · ');
    ctx.fillStyle = ok ? '#ffd23e' : '#b08080';
    ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText(cost + (r.needsFire && !fireNearby ? ' · needs campfire' : ''), px + panelW - 24, ry + 19);
  });
  ctx.restore();
}

function drawMessages(ctx, g, W, H) {
  ctx.save();
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  g.messages.slice(-4).forEach((m, i) => {
    const age = g.time - m.t;
    if (age > 6) return;
    ctx.globalAlpha = Math.max(0, 1 - (age - 4) / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    const w = ctx.measureText(m.text).width + 18;
    roundRect(ctx, 16, 76 + i * 26, w, 22, 6); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(m.text, 25, 87 + i * 26);
  });
  ctx.restore();
}

function drawTitle(ctx, g, W, H) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,8,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('Emberfall Vale', W / 2, H / 2 - 90);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('A survival game — gather by day, keep the fire lit, and live through the night.', W / 2, H / 2 - 44);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('WASD move · Click / Space gather & fight · E eat · C craft · Shift run', W / 2, H / 2 - 8);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(g.started ? 'Click to continue' : 'Click to begin', W / 2, H / 2 + 44);
  ctx.restore();
}

function drawGameOver(ctx, g, W, H) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,8,12,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6a5e';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('The vale claims another warden', W / 2, H / 2 - 60);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`You survived ${g.clock.day} day${g.clock.day === 1 ? '' : 's'} · Score ${g.score} · Wolves driven off ${g.wolvesRepelled}`, W / 2, H / 2 - 12);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Press R to try again', W / 2, H / 2 + 36);
  ctx.restore();
}

function shadeColor(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
