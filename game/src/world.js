// Emberfall Vale's rules and state, with no drawing and no browser in it: Mara,
// the vale's nodes, the prowlers, the fires, the day count, hunger and health.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound.
import { ATTACK_COOLDOWN, ATTACK_RANGE, DAY_LENGTH, DAY_SECONDS, DAYS_TO_WIN, FIST_DAMAGE, FIELD, GATHER_REACH, PLAYER, SPEAR_DAMAGE } from './config.js';
import { isDay } from './daynight.js';
import { nearestNode, nodeName, scatterNodes, sproutNode, stepGather } from './gather.js';
import { spawnCreature, stepCreature } from './creatures.js';

export const EVENT_GATHER = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_DAWN = 16;
export const EVENT_DUSK = 32;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createWorld(random) {
  const camp = { x: FIELD.width / 2, y: FIELD.height - 150 };
  const state = {
    player: { x: camp.x, y: camp.y, health: 100, hunger: 82, stamina: 100, facing: 1, moving: false, sprinting: false, swing: 0 },
    inventory: { wood: 0, stone: 0, fiber: 0, flint: 0, berries: 2, mushrooms: 0, meal: 0 },
    tools: { torch: false, axe: false, spear: false },
    built: { campfire: false, shelter: false, signal: false },
    crafted: {},
    nodes: [],
    creatures: [],
    fires: [],
    snares: [],
    shelter: null,
    day: 1,
    dayTime: 8,
    elapsed: 0,
    gathered: { wood: 0, stone: 0, fiber: 0, flint: 0, berries: 0, mushrooms: 0 },
    gatheredTotal: 0,
    drivenOff: 0,
    mealsCooked: 0,
    log: [],
    floaters: [],
    gather: { node: null, progress: 0 },
    attackCooldown: 0,
    lastHurtAt: -10,
    over: false,
    won: false,
    stats: { daysSurvived: 0 },
  };

  function logLine(text) {
    state.log.unshift(text);
    if (state.log.length > 5) state.log.length = 5;
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, color: color ?? '#ffd23c', life: 1.4 });
  }

  function reset() {
    state.player.x = camp.x;
    state.player.y = camp.y;
    state.player.health = 100;
    state.player.hunger = 82;
    state.player.stamina = 100;
    state.player.swing = 0;
    state.inventory = { wood: 0, stone: 0, fiber: 0, flint: 0, berries: 2, mushrooms: 0, meal: 0 };
    state.tools = { torch: false, axe: false, spear: false };
    state.built = { campfire: false, shelter: false, signal: false };
    state.crafted = {};
    state.nodes = scatterNodes(random, camp);
    state.creatures = [];
    state.fires = [];
    state.snares = [];
    state.shelter = null;
    state.day = 1;
    state.dayTime = 8;
    state.elapsed = 0;
    state.gathered = { wood: 0, stone: 0, fiber: 0, flint: 0, berries: 0, mushrooms: 0 };
    state.gatheredTotal = 0;
    state.drivenOff = 0;
    state.mealsCooked = 0;
    state.log = ['Mara Voss washed up in Emberfall Vale.', 'Gather wood and stone — build a campfire before dusk.'];
    state.floaters = [];
    state.gather = { node: null, progress: 0 };
    state.attackCooldown = 0;
    state.lastHurtAt = -10;
    state.over = false;
    state.won = false;
    state.stats.daysSurvived = 0;
  }

  function hurtPlayer(damage, name) {
    if (state.over || state.won) return;
    state.player.health = clamp(state.player.health - damage, 0, PLAYER.maxHealth);
    state.lastHurtAt = state.elapsed;
    floater(state.player.x, state.player.y - 30, `-${damage} ${name}`, '#ff6a5e');
    logLine(`${name} struck Mara for ${damage}.`);
    if (state.player.health <= 0) {
      state.over = true;
      logLine('Mara fell in Emberfall Vale.');
    }
  }

  function spawnNightPack() {
    const count = 1 + Math.min(3, state.day - 1);
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const x = clamp(state.player.x + Math.cos(angle) * 520, 40, FIELD.width - 40);
      const y = clamp(state.player.y + Math.sin(angle) * 300, 170, FIELD.groundY - 30);
      state.creatures.push(spawnCreature('jackal', x, y));
    }
    logLine(`Night ${state.day}: ${count} Ashjackal${count > 1 ? 's' : ''} slip from the treeline.`);
  }

  function spawnDayBirds() {
    const count = 1 + (state.day >= 3 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      state.creatures.push(spawnCreature('crow', 200 + random() * 880, 200 + random() * 200));
    }
  }

  function spawnBoar() {
    if (state.day >= 4 && !state.creatures.some((c) => c.kind === 'boar')) {
      state.creatures.push(spawnCreature('boar', 640 + (random() - 0.5) * 300, 190));
      logLine('Bristleback, the ember boar, roots on Cinder Ridge.');
    }
  }

  function onDawn() {
    state.day += 1;
    state.stats.daysSurvived = state.day - 1;
    // Snares pay off overnight: a caught crow becomes a meal in the pack.
    for (const snare of state.snares) {
      if (snare.set && !snare.caught) {
        snare.caught = true;
        state.inventory.meal = (state.inventory.meal ?? 0) + 1;
        logLine('Dawn: the snare caught a Cinder Crow — +1 Cooked Meal in the pack.');
      }
    }
    // Spent nodes are replaced by fresh sprouts.
    const fresh = [];
    for (const node of state.nodes) {
      if (node.spent) fresh.push(sproutNode(random, node.kind, camp));
      else fresh.push(node);
    }
    state.nodes = fresh;
    // Shelter sleep heals.
    if (state.built.shelter && Math.hypot(state.player.x - state.shelter.x, state.player.y - state.shelter.y) < 120) {
      state.player.health = clamp(state.player.health + 25, 0, PLAYER.maxHealth);
      logLine('Mara slept in her shelter — health +25.');
    }
    state.creatures = state.creatures.filter((c) => c.kind === 'boar');
    spawnDayBirds();
    spawnBoar();
    return EVENT_DAWN;
  }

  function attack() {
    if (state.attackCooldown > 0 || state.over || state.won) return;
    state.attackCooldown = ATTACK_COOLDOWN;
    state.player.swing = 0.25;
    const damage = state.tools.spear ? SPEAR_DAMAGE : FIST_DAMAGE;
    let hitAny = false;
    for (const creature of state.creatures) {
      const d = Math.hypot(creature.x - state.player.x, creature.y - state.player.y);
      if (d < ATTACK_RANGE + 20) {
        creature.hp -= damage;
        creature.flash = 0.25;
        // Knock the prowler back.
        const dx = creature.x - state.player.x;
        const dy = creature.y - state.player.y;
        const len = Math.hypot(dx, dy) || 1;
        creature.x += (dx / len) * 46;
        creature.y += (dy / len) * 46;
        floater(creature.x, creature.y - 24, `-${damage}`, '#ffd23c');
        hitAny = true;
        if (creature.hp <= 0) {
          creature.dead = true;
          state.drivenOff += 1;
          logLine(`${creature.name} driven off! (${state.drivenOff} so far)`);
          floater(creature.x, creature.y - 44, 'DRIVEN OFF!', '#7fae5a');
        }
      }
    }
    state.creatures = state.creatures.filter((c) => !c.dead);
    if (!hitAny) logLine(state.tools.spear ? 'Mara thrusts her spear at empty air.' : 'Mara swings — nothing there.');
  }

  /**
   * One fixed step. `move` is {x, y} in -1..1, `sprint` a boolean, `gathering`
   * whether the gather key or mouse is held, `wantAttack` a one-shot swing.
   */
  function step(dt, move, sprint, gathering, wantAttack) {
    let events = 0;
    if (state.over || state.won) return events;
    state.elapsed += dt;
    const wasDay = isDay(state.dayTime);
    state.dayTime += dt;
    if (state.dayTime >= DAY_LENGTH) {
      state.dayTime -= DAY_LENGTH;
      events |= onDawn();
      // Dawn of day 8 with no signal fire: the rescue skiff never came.
      if (state.day > DAYS_TO_WIN && !state.built.signal) {
        state.over = true;
        logLine('Dawn of day 8 — no signal burned on the ridge. The rescue skiff never came.');
        return events | EVENT_OVER;
      }
    }
    const nowDay = isDay(state.dayTime);
    if (wasDay && !nowDay) {
      events |= EVENT_DUSK;
      spawnNightPack();
      logLine('Dusk falls — the vale belongs to the Ashjackals now.');
    }

    // Movement and stamina.
    const speed = sprint && state.player.stamina > 1 ? PLAYER.sprint : PLAYER.walk;
    const len = Math.hypot(move.x, move.y);
    state.player.moving = len > 0.1;
    if (len > 0.1) {
      state.player.x = clamp(state.player.x + (move.x / len) * speed * dt, 24, FIELD.width - 24);
      state.player.y = clamp(state.player.y + (move.y / len) * speed * dt, 150, FIELD.groundY - 10);
      state.player.facing = move.x !== 0 ? Math.sign(move.x) : state.player.facing;
    }
    state.player.sprinting = sprint && len > 0.1 && state.player.stamina > 1;
    if (state.player.sprinting) state.player.stamina = clamp(state.player.stamina - PLAYER.staminaDrain * dt, 0, PLAYER.maxStamina);
    else state.player.stamina = clamp(state.player.stamina + PLAYER.staminaRegen * dt, 0, PLAYER.maxStamina);
    if (state.attackCooldown > 0) state.attackCooldown -= dt;
    if (state.player.swing > 0) state.player.swing -= dt;
    if (wantAttack) attack();

    // Hunger, starvation, and campfire warmth.
    state.player.hunger = clamp(state.player.hunger - PLAYER.hungerPerSecond * dt, 0, PLAYER.maxHunger);
    if (state.player.hunger <= 0) {
      state.player.health = clamp(state.player.health - PLAYER.starvePerSecond * dt, 0, PLAYER.maxHealth);
      if (state.player.health <= 0) {
        state.over = true;
        logLine('Mara starved in the vale.');
        return events | EVENT_OVER;
      }
    }
    const nearFire = state.fires.some((f) => f.lit && Math.hypot(f.x - state.player.x, f.y - state.player.y) < 150);
    if (nearFire && !nowDay) state.player.health = clamp(state.player.health + 1.2 * dt, 0, PLAYER.maxHealth);

    // Fires burn down (the signal fire never does).
    for (const fire of state.fires) {
      if (!fire.signal && fire.lit) {
        fire.fuel -= dt;
        if (fire.fuel <= 0) {
          fire.lit = false;
          logLine('The campfire burned out — feed it wood to relight.');
        }
      }
    }

    // Gathering.
    const node = nearestNode(state.nodes, state.player.x, state.player.y, GATHER_REACH);
    state.gather.node = gathering ? node : null;
    const harvest = stepGather(state.gather, dt, state.tools.axe, gathering && node !== null);
    if (harvest !== null) {
      for (const [key, amount] of Object.entries(harvest.yields)) {
        state.inventory[key] = (state.inventory[key] ?? 0) + amount;
        state.gathered[key] = (state.gathered[key] ?? 0) + amount;
        state.gatheredTotal += amount;
      }
      const names = Object.entries(harvest.yields).map(([k, a]) => `+${a} ${k}`).join(' ');
      floater(harvest.node.x, harvest.node.y - 30, names, '#ffd23c');
      logLine(`Gathered ${names} from a ${nodeName(harvest.node.kind)}.`);
      events |= EVENT_GATHER;
    }

    // Creatures.
    const ctx = {
      player: state.player,
      dayTime: state.dayTime,
      fires: state.fires,
      torchLit: state.tools.torch,
      hurtPlayer,
    };
    for (const creature of state.creatures) {
      const result = stepCreature(creature, dt, ctx);
      if (result === 'bite') events |= EVENT_HIT;
      if (state.over) return events | EVENT_OVER;
    }
    state.creatures = state.creatures.filter((c) => c.hp > 0);

    // Floaters fade.
    for (const f of state.floaters) {
      f.life -= dt;
      f.y -= 22 * dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    // The win: the signal fire burns on Cinder Ridge at dawn of day 8 — or at once.
    if (state.built.signal) {
      state.won = true;
      return events | EVENT_WIN;
    }
    return events;
  }

  reset();
  return { state, reset, step, hurtPlayer, logLine, floater, attack };
}
