// Emberfall Vale: every tuning number, name and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 700 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seven days to rescue: each day is one minute of play (36 s of daylight, 24 s of night). */
export const DAYS_TO_WIN = 7;
export const DAY_LENGTH = 60;
export const DAY_SECONDS = 36;

export const PLAYER = {
  radius: 16,
  walk: 190,
  sprint: 300,
  maxHealth: 100,
  maxHunger: 100,
  maxStamina: 100,
  hungerPerSecond: 0.55,
  starvePerSecond: 3,
  staminaDrain: 22,
  staminaRegen: 13,
};

/** Mara Voss, cartographer of the Ashwood Vale, stranded when her skiff wrecked on the Emberfall. */
export const HERO = { name: 'Mara Voss', title: 'cartographer', home: 'the Ashwood Vale' };

/** The vale itself: Emberfall Vale, a pine valley under a ridge, still smouldering from the ember-storm. */
export const VALE = { name: 'Emberfall Vale', ridge: 'Cinder Ridge', river: 'the Emberfall' };

/** The six gatherable resources. */
export const RESOURCE = {
  wood: { name: 'Wood', icon: '🪵', color: '#b07a45' },
  stone: { name: 'Stone', icon: '🪨', color: '#9aa3ad' },
  fiber: { name: 'Fiber', icon: '🌿', color: '#7fae5a' },
  flint: { name: 'Flint', icon: '✦', color: '#d8d3c3' },
  berries: { name: 'Berries', icon: '🫐', color: '#7a5fd0' },
  mushrooms: { name: 'Mushrooms', icon: '🍄', color: '#e0a458' },
};

/** The nine recipes. A recipe is craftable when its cost is affordable and its `needs` holds. */
export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: { wood: 4, stone: 2 }, needs: null, blurb: 'Light, warmth, cooking' },
  { id: 'torch', name: 'Torch', cost: { wood: 1, fiber: 1 }, needs: null, blurb: 'Keeps jackals at bay' },
  { id: 'axe', name: 'Stone Axe', cost: { wood: 2, stone: 2, flint: 1 }, needs: null, blurb: 'Gather twice as fast' },
  { id: 'spear', name: 'Spear', cost: { wood: 2, flint: 2 }, needs: null, blurb: 'Drive off prowlers' },
  { id: 'snare', name: 'Snare', cost: { fiber: 3, wood: 1 }, needs: null, blurb: 'Catches a crow by dawn' },
  { id: 'shelter', name: 'Shelter', cost: { wood: 6, fiber: 4 }, needs: null, blurb: 'Sleep heals at night' },
  { id: 'bandage', name: 'Bandage', cost: { fiber: 2 }, needs: null, blurb: 'Heal 30 health' },
  { id: 'meal', name: 'Cooked Meal', cost: { berries: 1, mushrooms: 1 }, needs: 'campfire', blurb: 'Restores 45 hunger' },
  { id: 'signal', name: 'Signal Fire', cost: { wood: 8, flint: 4 }, needs: 'campfire', blurb: 'Light it on the ridge — rescue' },
];

/** The three night prowlers of the vale, each with its own look and temper. */
export const CREATURES = {
  jackal: { name: 'Ashjackal', hp: 12, speed: 132, damage: 12, aggro: 420, color: '#3a3340' },
  crow: { name: 'Cinder Crow', hp: 4, speed: 150, damage: 4, aggro: 260, color: '#1c1a20' },
  boar: { name: 'Bristleback', hp: 30, speed: 105, damage: 20, aggro: 300, color: '#4a2f22' },
};

export const NODE = {
  pine: { name: 'Ember Pine', yields: { wood: 2, fiber: 1 }, hits: 3, color: '#2e5233' },
  boulder: { name: 'Soot Boulder', yields: { stone: 2, flint: 1 }, hits: 3, color: '#6d7278' },
  bush: { name: 'Duskberry Bush', yields: { berries: 3 }, hits: 2, color: '#5a3d7a' },
  shroom: { name: 'Glowcap Patch', yields: { mushrooms: 2 }, hits: 2, color: '#c98a3d' },
};

export const GATHER_SECONDS = 0.8;
export const AXE_GATHER_SECONDS = 0.4;
/** How close Mara must stand to a node to work it. */
export const GATHER_REACH = 78;
export const ATTACK_RANGE = 110;
export const ATTACK_COOLDOWN = 0.45;
export const SPEAR_DAMAGE = 6;
export const FIST_DAMAGE = 2;

export const PALETTE = {
  duskSkyTop: '#1a1430',
  duskSkyMid: '#3d2340',
  duskSkyLow: '#7a3b2e',
  daySkyTop: '#7d9bb8',
  daySkyMid: '#b98a5e',
  daySkyLow: '#e0a458',
  ground: '#4a3626',
  groundDark: '#3a2a1e',
  ash: '#6b5a44',
  ember: '#ff9a3c',
  emberHot: '#ffd23c',
  panel: '#241a12',
  panelEdge: '#8a6a3f',
  text: '#f2e8d5',
  muted: '#b8a888',
  health: '#c94b3c',
  hunger: '#e0a458',
  stamina: '#7fae5a',
  night: '#14101f',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall-vale.best-day';
