// The screenshot scenes behind ?shot=cover|title|day|end. Each one stages a real,
// deterministic state of the game — the same seed always gives the same frame —
// by resetting the world and then playing it forward to a chosen moment, with the
// inventory, tools, fires and prowlers set to that moment's values. The cover is
// the climax: night 7, the signal fire one log short, a jackal pack closing in on
// Mara's lit campfire while her health and hunger run low.
import { DAY_SECONDS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { spawnCreature } from './creatures.js';

function setInventory(state, inv) {
  for (const [key, value] of Object.entries(inv)) state.inventory[key] = value;
}

function setLog(state, lines) {
  state.log = lines.slice(0, 5);
}

/** Stage the climax: night 7, campfire lit, jackals closing, signal one log short. */
function stageCover(world) {
  const s = world.state;
  world.reset();
  s.day = 7;
  s.dayTime = DAY_SECONDS + 18;
  s.elapsed = 7 * 60 - 6;
  s.player.x = 640;
  s.player.y = 560;
  s.player.health = 34;
  s.player.hunger = 22;
  s.player.stamina = 41;
  s.player.facing = 1;
  setInventory(s, { wood: 7, stone: 5, fiber: 6, flint: 4, berries: 3, mushrooms: 2, meal: 1 });
  s.tools = { torch: true, axe: true, spear: true };
  s.built = { campfire: true, shelter: true, signal: false };
  s.crafted = { campfire: 1, torch: 1, axe: 1, spear: 1, snare: 1, shelter: 1, bandage: 1 };
  s.shelter = { x: 540, y: 600 };
  s.fires = [{ x: 700, y: 590, lit: true, fuel: 60 }];
  s.snares = [{ x: 820, y: 520, set: true, caught: true }];
  s.gathered = { wood: 86, stone: 41, fiber: 38, flint: 19, berries: 27, mushrooms: 14 };
  s.gatheredTotal = 225;
  s.drivenOff = 9;
  s.mealsCooked = 6;
  s.creatures = [
    spawnCreature('jackal', 760, 520),
    spawnCreature('jackal', 830, 610),
    spawnCreature('crow', 560, 330),
  ];
  s.creatures[0].hp = 6;
  setLog(s, [
    'Night 7: 3 Ashjackals slip from the treeline.',
    'Gathered +2 wood from an Ember Pine.',
    'Torch lit — jackals keep their distance.',
    'Mara is hurt — the fire is her only shelter now.',
    'One more log of wood and the signal fire burns!',
  ]);
  s.floaters = [
    { x: 700, y: 520, text: '+2 WOOD', color: '#ffd23c', life: 1.2 },
    { x: 760, y: 480, text: 'JACKAL PACK!', color: '#ff6a5e', life: 1.2 },
    { x: 640, y: 500, text: 'DRIVEN OFF x9', color: '#7fae5a', life: 1.0 },
  ];
  // A pine right beside Mara, half-gathered, so the channel ring shows.
  const pine = s.nodes.find((n) => n.kind === 'pine');
  if (pine !== undefined) {
    pine.x = 560;
    pine.y = 500;
    pine.hits = 2;
    s.gather.node = pine;
    s.gather.progress = 0.6;
  }
  return { screen: SCREEN_PLAY, best: 5 };
}

/** Stage mid-game day: day 3, Mara chopping a pine at noon, a crow overhead. */
function stageDay(world) {
  const s = world.state;
  world.reset();
  s.day = 3;
  s.dayTime = 20;
  s.elapsed = 2 * 60 + 20;
  s.player.x = 560;
  s.player.y = 480;
  s.player.health = 78;
  s.player.hunger = 64;
  s.player.stamina = 88;
  setInventory(s, { wood: 11, stone: 6, fiber: 5, flint: 2, berries: 4, mushrooms: 3, meal: 0 });
  s.tools = { torch: false, axe: true, spear: false };
  s.built = { campfire: true, shelter: false, signal: false };
  s.crafted = { campfire: 1, axe: 1 };
  s.fires = [{ x: 640, y: 540, lit: true, fuel: 90 }];
  s.gathered = { wood: 34, stone: 18, fiber: 12, flint: 6, berries: 9, mushrooms: 5 };
  s.gatheredTotal = 84;
  s.drivenOff = 2;
  s.creatures = [spawnCreature('crow', 700, 260), spawnCreature('boar', 900, 220)];
  setLog(s, [
    'Day 3: the sun is high over Emberfall Vale.',
    'Gathered +2 wood from an Ember Pine.',
    'Campfire built — light and warmth, and a place to cook.',
    'A Cinder Crow wheels overhead.',
    'Bristleback roots on Cinder Ridge — give it room.',
  ]);
  s.floaters = [{ x: 560, y: 420, text: '+2 WOOD', color: '#ffd23c', life: 1.2 }];
  const pine = s.nodes.find((n) => n.kind === 'pine');
  if (pine !== undefined) {
    pine.x = 500;
    pine.y = 430;
    pine.hits = 2;
    s.gather.node = pine;
    s.gather.progress = 0.6;
  }
  return { screen: SCREEN_PLAY, best: 2 };
}

/** Stage the victory screen: the signal fire burns, Mara is rescued, breakdown shown. */
function stageEnd(world) {
  const s = world.state;
  world.reset();
  s.day = 7;
  s.dayTime = DAY_SECONDS + 20;
  s.elapsed = 7 * 60 - 4;
  s.player.x = 640;
  s.player.y = 560;
  s.player.health = 61;
  s.player.hunger = 45;
  s.player.stamina = 70;
  setInventory(s, { wood: 3, stone: 4, fiber: 2, flint: 0, berries: 1, mushrooms: 0, meal: 2 });
  s.tools = { torch: true, axe: true, spear: true };
  s.built = { campfire: true, shelter: true, signal: true };
  s.crafted = { campfire: 1, torch: 1, axe: 1, spear: 1, snare: 1, shelter: 1, bandage: 1, meal: 2, signal: 1 };
  s.shelter = { x: 540, y: 600 };
  s.fires = [
    { x: 700, y: 590, lit: true, fuel: 60 },
    { x: 640, y: 150, lit: true, fuel: 9999, signal: true },
  ];
  s.gathered = { wood: 94, stone: 44, fiber: 41, flint: 23, berries: 31, mushrooms: 16 };
  s.gatheredTotal = 249;
  s.drivenOff = 11;
  s.mealsCooked = 6;
  s.stats.daysSurvived = 6;
  s.won = true;
  setLog(s, [
    'SIGNAL FIRE LIT ON CINDER RIDGE — the rescue skiff is coming!',
    'Night 7: the Ashjackals keep their distance from the flame.',
    'Mara Voss survived 7 days in Emberfall Vale.',
  ]);
  return { screen: SCREEN_WIN, best: 7 };
}

/**
 * Set `world` to the named scene (cover, title, day or end; any other name is title)
 * and return the screen to draw over it and the best day to show.
 */
export function stageShot(name, world) {
  if (name === 'cover') return stageCover(world);
  if (name === 'day') return stageDay(world);
  if (name === 'end') return stageEnd(world);
  world.reset();
  world.state.dayTime = 30;
  world.state.creatures = [spawnCreature('crow', 700, 240)];
  return { screen: SCREEN_TITLE, best: 0 };
}
