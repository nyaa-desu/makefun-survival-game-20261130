// Gathering: Mara works a node (pine, boulder, bush, glowcap patch) by standing close
// and holding E or the mouse on it. A channel fills; when it completes, the node's
// yields drop into the inventory and the node loses a hit. A spent node crumbles and a
// fresh one sprouts somewhere else at the next dawn.
import { AXE_GATHER_SECONDS, GATHER_SECONDS, NODE } from './config.js';

/** A node's display name for the log, from its kind. */
export function nodeName(kind) {
  return { pine: 'Ember Pine', boulder: 'Soot Boulder', bush: 'Duskberry Bush', shroom: 'Glowcap Patch' }[kind] ?? kind;
}

/** The node nearest (x, y) within `reach`, or null. */
export function nearestNode(nodes, x, y, reach) {
  let best = null;
  let bestDist = reach;
  for (const node of nodes) {
    if (node.hits <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

/**
 * Advance the gather channel. `gather` is the world's gather state
 * ({ node, progress }); `hasAxe` halves the channel. Returns the yields object
 * when a node is harvested, or null.
 */
export function stepGather(gather, dt, hasAxe, working) {
  if (!working || gather.node === null || gather.node.hits <= 0) {
    gather.progress = 0;
    return null;
  }
  const seconds = hasAxe ? AXE_GATHER_SECONDS : GATHER_SECONDS;
  gather.progress += dt / seconds;
  if (gather.progress < 1) return null;
  gather.progress = 0;
  const node = gather.node;
  node.hits -= 1;
  if (node.hits <= 0) node.spent = true;
  const spec = NODE[node.kind];
  const yields = {};
  for (const [key, amount] of Object.entries(spec.yields)) yields[key] = amount;
  return { node, yields };
}

/** A fresh node of `kind` at a random spot inside the vale, away from the camp. */
export function sproutNode(random, kind, camp) {
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 12; tries++) {
    x = 70 + random() * 1140;
    y = 190 + random() * 470;
    if (Math.hypot(x - camp.x, y - camp.y) > 130) break;
  }
  return { kind, x, y, hits: NODE[kind].hits, spent: false, sway: random() * Math.PI * 2 };
}

/** Scatter the vale's first nodes with the seeded random. */
export function scatterNodes(random, camp) {
  const kinds = ['pine', 'pine', 'pine', 'pine', 'pine', 'pine', 'pine', 'pine', 'boulder', 'boulder', 'boulder', 'boulder', 'bush', 'bush', 'bush', 'bush', 'shroom', 'shroom', 'shroom'];
  return kinds.map((kind) => sproutNode(random, kind, camp));
}
