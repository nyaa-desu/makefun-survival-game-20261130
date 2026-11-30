// The three prowlers of Emberfall Vale and how each hunts.
//   Ashjackal — a lean grey hunter that only comes out at night, circling in until it
//     can bite, and kept back by torchlight and campfire light.
//   Cinder Crow — a soot-black bird that wheels overhead by day and swoops to peck.
//   Bristleback — the ember boar of Cinder Ridge, slow until you are close, then a charge.
// A creature is a plain object: { kind, x, y, hp, state, tx, ty, cooldown, ... }.
import { CREATURES, FIELD } from './config.js';
import { isDay } from './daynight.js';

export const CREATURE_JACKAL = 'jackal';
export const CREATURE_CROW = 'crow';
export const CREATURE_BOAR = 'boar';

/** How far a torch or a lit campfire keeps a jackal from the player. */
export const TORCH_WARD = 130;
export const FIRE_WARD = 170;
/** How close a crow must be to stoop into a swoop. */
const CROW_SWOOP_RANGE = 130;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** A fresh creature of `kind` at (x, y). */
export function spawnCreature(kind, x, y) {
  const spec = CREATURES[kind];
  return {
    kind,
    name: spec.name,
    x,
    y,
    hp: spec.hp,
    maxHp: spec.hp,
    speed: spec.speed,
    damage: spec.damage,
    aggro: spec.aggro,
    state: 'prowl',
    tx: x,
    ty: y,
    cooldown: 0,
    swoopTimer: 2 + Math.random() * 3,
    wanderTimer: 0,
    flash: 0,
  };
}

/**
 * One creature's step. `ctx` carries the player, the lit fires, whether the player
 * holds a torch, and a `hurtPlayer(damage, name)` callback. Returns 'bite' when the
 * creature lands a hit, so the caller can log it and play the sound.
 */
export function stepCreature(creature, dt, ctx) {
  const spec = CREATURES[creature.kind];
  const player = ctx.player;
  const dist = distance(creature.x, creature.y, player.x, player.y);
  if (creature.cooldown > 0) creature.cooldown -= dt;
  if (creature.flash > 0) creature.flash -= dt;

  if (creature.kind === CREATURE_CROW) {
    // Crows wheel in wide circles by day and swoop when the player lingers below.
    creature.wanderTimer -= dt;
    if (creature.wanderTimer <= 0) {
      creature.tx = player.x + (Math.random() - 0.5) * 360;
      creature.ty = player.y + (Math.random() - 0.5) * 260;
      creature.wanderTimer = 2.5 + Math.random() * 2;
    }
    const swooping = dist < CROW_SWOOP_RANGE && creature.swoopTimer <= 0;
    creature.swoopTimer -= dt;
    const speed = swooping ? spec.speed * 1.9 : spec.speed * 0.7;
    const dx = (swooping ? player.x : creature.tx) - creature.x;
    const dy = (swooping ? player.y : creature.ty) - creature.y;
    const len = Math.hypot(dx, dy) || 1;
    creature.x += (dx / len) * speed * dt;
    creature.y += (dy / len) * speed * dt;
    if (swooping && dist < 26 && creature.cooldown <= 0) {
      creature.cooldown = 1.4;
      creature.swoopTimer = 3 + Math.random() * 2;
      ctx.hurtPlayer(spec.damage, spec.name);
      return 'bite';
    }
    return null;
  }

  if (creature.kind === CREATURE_BOAR) {
    // Bristleback grazes until you come close, then lowers its head and charges.
    if (creature.state === 'charge') {
      const dx = player.x - creature.x;
      const dy = player.y - creature.y;
      const len = Math.hypot(dx, dy) || 1;
      creature.x += (dx / len) * spec.speed * 2.1 * dt;
      creature.y += (dy / len) * spec.speed * 2.1 * dt;
      if (dist < 30 && creature.cooldown <= 0) {
        creature.cooldown = 2.2;
        creature.state = 'prowl';
        ctx.hurtPlayer(spec.damage, spec.name);
        return 'bite';
      }
      if (dist > spec.aggro * 1.4) creature.state = 'prowl';
    } else if (dist < spec.aggro * 0.55) {
      creature.state = 'charge';
    } else {
      creature.wanderTimer -= dt;
      if (creature.wanderTimer <= 0) {
        creature.tx = Math.min(FIELD.width - 60, Math.max(60, creature.x + (Math.random() - 0.5) * 220));
        creature.ty = Math.min(FIELD.groundY - 40, Math.max(180, creature.y + (Math.random() - 0.5) * 140));
        creature.wanderTimer = 3 + Math.random() * 3;
      }
      const dx = creature.tx - creature.x;
      const dy = creature.ty - creature.y;
      const len = Math.hypot(dx, dy) || 1;
      if (len > 8) {
        creature.x += (dx / len) * spec.speed * 0.35 * dt;
        creature.y += (dy / len) * spec.speed * 0.35 * dt;
      }
    }
    return null;
  }

  // Ashjackal: hunts only at night. By day it skulks at the treeline, out of reach.
  const night = !isDay(ctx.dayTime);
  const warded = ctx.torchLit && dist < TORCH_WARD;
  const fireSafe = ctx.fires.some((f) => f.lit && distance(creature.x, creature.y, f.x, f.y) < FIRE_WARD);
  if (!night) {
    // Skulk away from the player toward the treeline.
    const dx = creature.x - player.x;
    const dy = creature.y - player.y;
    const len = Math.hypot(dx, dy) || 1;
    creature.x += (dx / len) * spec.speed * 0.5 * dt;
    creature.y += (dy / len) * spec.speed * 0.5 * dt;
    return null;
  }
  if (warded || fireSafe) {
    // Circle just outside the light, waiting for it to die.
    const angle = Math.atan2(creature.y - player.y, creature.x - player.x) + dt * 0.9;
    const radius = (ctx.torchLit ? TORCH_WARD : FIRE_WARD) + 24;
    creature.x = player.x + Math.cos(angle) * radius;
    creature.y = player.y + Math.sin(angle) * radius * 0.7;
    return null;
  }
  if (dist > spec.aggro) {
    creature.wanderTimer -= dt;
    if (creature.wanderTimer <= 0) {
      creature.tx = player.x + (Math.random() - 0.5) * 200;
      creature.ty = player.y + (Math.random() - 0.5) * 140;
      creature.wanderTimer = 2 + Math.random() * 2;
    }
    const dx = creature.tx - creature.x;
    const dy = creature.ty - creature.y;
    const len = Math.hypot(dx, dy) || 1;
    if (len > 10) {
      creature.x += (dx / len) * spec.speed * 0.45 * dt;
      creature.y += (dy / len) * spec.speed * 0.45 * dt;
    }
    return null;
  }
  // Close in and bite.
  const dx = player.x - creature.x;
  const dy = player.y - creature.y;
  const len = Math.hypot(dx, dy) || 1;
  creature.x += (dx / len) * spec.speed * dt;
  creature.y += (dy / len) * spec.speed * dt;
  if (dist < 30 && creature.cooldown <= 0) {
    creature.cooldown = 1.6;
    ctx.hurtPlayer(spec.damage, spec.name);
    return 'bite';
  }
  return null;
}
