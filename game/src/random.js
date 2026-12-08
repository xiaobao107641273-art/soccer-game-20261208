// Seeded randomness (mulberry32) so the crowd, the kickoff and every staged
// screenshot reproduce exactly from one seed.

/** A small fast seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from an array with a seeded random function. */
export function pick(rnd, items) {
  return items[Math.floor(rnd() * items.length)];
}

/** A float in [min, max) from a seeded random function. */
export function range(rnd, min, max) {
  return min + rnd() * (max - min);
}
