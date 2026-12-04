// Letter values (Scrabble-style) and the weighted rain that drops them.
// Common letters fall often and pay little; rare letters fall rarely and pay a lot.
import { pickWeighted } from "./random.js";

export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// [letter, weight] — tuned so real English words are formable from the rain.
const RAIN_TABLE = [
  ["E", 12], ["A", 9], ["I", 9], ["O", 8], ["N", 7], ["R", 7], ["T", 7],
  ["L", 6], ["S", 6], ["U", 5], ["D", 4], ["G", 4], ["B", 3], ["C", 3],
  ["M", 3], ["P", 3], ["F", 2], ["H", 2], ["V", 2], ["W", 2], ["Y", 2],
  ["K", 1], ["J", 1], ["X", 1], ["Q", 1], ["Z", 1],
];

export function valueOf(letter) {
  return LETTER_VALUES[letter] || 1;
}

export function isRare(letter) {
  return LETTER_VALUES[letter] >= 5;
}

export function nextRainLetter(rng) {
  return pickWeighted(rng, RAIN_TABLE);
}

// Score for a banked word: sum of letter values x length bonus x combo.
// Length bonus: 3 letters = x1, 4 = x1.5, 5 = x2, 6 = x2.5, 7+ = x3.
export function lengthBonus(len) {
  if (len <= 3) return 1;
  if (len === 4) return 1.5;
  if (len === 5) return 2;
  if (len === 6) return 2.5;
  return 3;
}

export function comboMultiplier(combo) {
  // combo counts consecutive banked words: 1 -> x1, 2 -> x1.25, ... cap x3.
  return Math.min(3, 1 + 0.25 * (combo - 1));
}

export function scoreWord(word, combo) {
  let base = 0;
  for (const ch of word) base += valueOf(ch);
  return Math.round(base * lengthBonus(word.length) * comboMultiplier(combo));
}
