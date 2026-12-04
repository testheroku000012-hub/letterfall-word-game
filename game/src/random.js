// Seeded RNG (mulberry32) so a game can be replayed from a ?seed= value.
// Default seed comes from the clock; the playtest harness pins ?seed=20261204.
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

export function seedFromUrl() {
  try {
    const m = new URLSearchParams(window.location.search).get("seed");
    if (m !== null && /^\d+$/.test(m)) return parseInt(m, 10) >>> 0;
  } catch (_) { /* ignore */ }
  return (Date.now() % 2147483647) >>> 0;
}

export function pickWeighted(rng, entries) {
  // entries: array of [value, weight]. Returns one value.
  let total = 0;
  for (const e of entries) total += e[1];
  let roll = rng() * total;
  for (const e of entries) {
    roll -= e[1];
    if (roll <= 0) return e[0];
  }
  return entries[entries.length - 1][0];
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}
