// Crafting: the nine recipes of Emberfall Vale. A recipe is craftable when its cost
// is affordable and its `needs` is built (a Cooked Meal and the Signal Fire need a
// lit campfire). Crafting spends the resources, grants the item or the structure,
// and writes a line to the event log — the spend-one-resource-to-save-another
// choices are the heart of the game: flint for a spear or for the signal fire,
// fiber for a bandage or a snare, berries eaten raw or cooked into a meal.
import { RECIPES } from './config.js';

/** The recipe with `id`, or null. */
export function recipeById(id) {
  return RECIPES.find((r) => r.id === id) ?? null;
}

/** Whether `recipe` can be crafted right now, and why not when it cannot. */
export function canCraft(state, recipe) {
  if (recipe.needs === 'campfire' && !state.built.campfire) return { ok: false, why: 'Needs a campfire' };
  if (recipe.id === 'signal' && state.built.signal) return { ok: false, why: 'Signal fire already lit' };
  if (recipe.id === 'campfire' && state.built.campfire) return { ok: false, why: 'Campfire already built' };
  if (recipe.id === 'shelter' && state.built.shelter) return { ok: false, why: 'Shelter already built' };
  for (const [key, amount] of Object.entries(recipe.cost)) {
    if ((state.inventory[key] ?? 0) < amount) return { ok: false, why: `Needs ${amount} ${key}` };
  }
  return { ok: true, why: '' };
}

/**
 * Craft `recipe`: spend the cost, apply the effect, and return the log line.
 * Callers check canCraft first; this assumes it passed.
 */
export function craft(state, recipe) {
  for (const [key, amount] of Object.entries(recipe.cost)) state.inventory[key] -= amount;
  state.crafted[recipe.id] = (state.crafted[recipe.id] ?? 0) + 1;
  switch (recipe.id) {
    case 'campfire':
      state.built.campfire = true;
      state.fires.push({ x: state.player.x + 60, y: state.player.y + 30, lit: true, fuel: 120 });
      return 'Campfire built — light and warmth, and a place to cook.';
    case 'shelter':
      state.built.shelter = true;
      state.shelter = { x: state.player.x - 70, y: state.player.y + 40 };
      return 'Shelter raised — sleep here at night to heal.';
    case 'torch':
      state.tools.torch = true;
      return 'Torch lit — jackals keep their distance from its flame.';
    case 'axe':
      state.tools.axe = true;
      return 'Stone Axe hafted — gathering takes half the time.';
    case 'spear':
      state.tools.spear = true;
      return 'Spear sharpened — press F to drive a prowler off.';
    case 'snare':
      state.snares.push({ x: state.player.x + 40, y: state.player.y - 20, set: true, caught: false });
      return 'Snare set near the bushes — check it at dawn.';
    case 'bandage':
      state.player.health = Math.min(100, state.player.health + 30);
      return 'Bandage bound — health +30.';
    case 'meal':
      state.inventory.meal = (state.inventory.meal ?? 0) + 1;
      return 'Cooked Meal ready — restores 45 hunger.';
    case 'signal':
      state.built.signal = true;
      state.fires.push({ x: 640, y: 150, lit: true, fuel: 9999, signal: true });
      return 'SIGNAL FIRE LIT ON CINDER RIDGE — the rescue skiff is coming!';
    default:
      return `${recipe.name} crafted.`;
  }
}

/** Eating: berries raw (+18 hunger) or a cooked meal (+45). Returns the log line or ''. */
export function eat(state, kind) {
  if (kind === 'berries') {
    if ((state.inventory.berries ?? 0) < 1) return '';
    state.inventory.berries -= 1;
    state.player.hunger = Math.min(100, state.player.hunger + 18);
    return 'Ate duskberries — hunger +18.';
  }
  if (kind === 'meal') {
    if ((state.inventory.meal ?? 0) < 1) return '';
    state.inventory.meal -= 1;
    state.player.hunger = Math.min(100, state.player.hunger + 45);
    return 'Ate a Cooked Meal — hunger +45.';
  }
  return '';
}
