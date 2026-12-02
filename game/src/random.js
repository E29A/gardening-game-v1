// Lumina Greenhouse — a small seedable random generator.
// The game uses it for the morning seed delivery and for sparkle scatter, so
// a fixed seed replays the same run. Mulberry32 is tiny, fast and good
// enough for a game; nothing here needs cryptographic randomness.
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

// An integer in [min, max] from a generator made by mulberry32.
export function randInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

// Pick one element of an array at random.
export function randPick(random, array) {
  return array[Math.floor(random() * array.length)];
}
