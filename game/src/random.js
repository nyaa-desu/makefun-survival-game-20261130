// A tiny seeded random number generator (mulberry32), so a seed always deals the
// same vale: the same pines, boulders and berry bushes in the same places.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `list` with the seeded random (undefined for an empty list). */
export function pick(random, list) {
  if (list.length === 0) return undefined;
  return list[Math.floor(random() * list.length)];
}

/** A number between `min` and `max` with the seeded random. */
export function range(random, min, max) {
  return min + random() * (max - min);
}
