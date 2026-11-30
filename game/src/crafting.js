// crafting.js — what the gathered things become: fire, light, food and fences.

export const RECIPES = [
  {
    id: 'torch', name: 'Pine Torch', icon: '🔥',
    desc: 'A burning brand. Wolves keep their distance while you carry it.',
    cost: { wood: 1, flint: 1 }, makes: 'torch', n: 1,
  },
  {
    id: 'campfire', name: 'Campfire', icon: '🏕️',
    desc: 'Set it down and it burns all night: light, warmth, and a safe ring wolves will not cross. Roasts berries.',
    cost: { wood: 5, stone: 3 }, makes: 'fire', n: 1,
  },
  {
    id: 'spear', name: 'Flint Spear', icon: '🗡️',
    desc: 'A sharpened flint head on a pine shaft. Your swings hit twice as hard.',
    cost: { wood: 3, flint: 2 }, makes: 'spear', n: 1,
  },
  {
    id: 'palisade', name: 'Palisade', icon: '🪵',
    desc: 'A stout wooden stake driven into the ground. Wolves cannot pass it.',
    cost: { wood: 4 }, makes: 'palisade', n: 1,
  },
  {
    id: 'roast', name: 'Roast Berries', icon: '🍲',
    desc: 'Needs a campfire burning. Turns 3 raw berries into 2 roasted ones — far more filling, and they mend you.',
    cost: { berry: 3 }, makes: 'cooked', n: 2, needsFire: true,
  },
];

export function canCraft(player, recipe, fireNearby) {
  if (recipe.needsFire && !fireNearby) return false;
  for (const [kind, n] of Object.entries(recipe.cost)) {
    const have = kind === 'cooked' ? player.cooked : (player.inventory[kind] || 0);
    if (have < n) return false;
  }
  return true;
}

export function craft(player, recipe) {
  for (const [kind, n] of Object.entries(recipe.cost)) {
    if (kind === 'cooked') player.cooked -= n;
    else player.inventory[kind] -= n;
  }
  if (recipe.makes === 'torch') player.inventory.torch += 1;
  else if (recipe.makes === 'spear') player.inventory.spear += 1;
  else if (recipe.makes === 'cooked') player.cooked += recipe.n;
  return recipe.makes; // 'fire' and 'palisade' are placed in the world by main.js
}

export function createFire(x, y) {
  return { kind: 'fire', x, y, radius: 200, fuel: 9999, flicker: Math.random() * 10 };
}

export function createPalisade(x, y) {
  return { kind: 'palisade', x, y, radius: 26, hp: 60 };
}
