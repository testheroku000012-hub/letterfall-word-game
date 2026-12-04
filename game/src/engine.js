// Letterfall engine — the game state machine. Pure logic; rendering lives in
// render.js and input wiring in input.js, so this file is easy to test.
import { mulberry32, seedFromUrl } from "./random.js";
import { isWord, WORDS } from "./words.js";
import { nextRainLetter, valueOf, scoreWord } from "./letters.js";

export const COLS = 8;
export const PLAY_W = 960;
export const PLAY_H = 560;
export const COL_W = PLAY_W / COLS; // 120
export const TILE_W = 96;
export const TILE_H = 44;
export const DANGER_Y = 496; // a tile whose bottom passes this line burns
export const POINTS_PER_LEVEL = 150;
export const MAX_LIVES = 3;

let nextTileId = 1;

export function makeTile(rng, col, y, letter) {
  const ch = letter || nextRainLetter(rng);
  return {
    id: nextTileId++,
    col,
    letter: ch,
    value: valueOf(ch),
    x: col * COL_W + (COL_W - TILE_W) / 2,
    y,
    vy: 0, // set by engine from level
    held: false, // true while the tile sits in the word tray
    born: Date.now(),
  };
}

export class Game {
  constructor(opts = {}) {
    this.rng = mulberry32(opts.seed ?? seedFromUrl());
    this.phase = "menu"; // menu | playing | paused | over
    this.reset();
  }

  reset() {
    this.score = 0;
    this.level = 1;
    this.lives = MAX_LIVES;
    this.combo = 0;
    this.levelProgress = 0;
    this.tiles = [];
    this.tray = []; // tiles held in the current word, in order
    this.particles = [];
    this.floaters = [];
    this.wordsBanked = []; // { word, points }
    this.bestWord = null;
    this.spawnTimer = 0;
    this.elapsed = 0;
    this.burns = 0;
    this.shake = 0;
    this.flash = 0; // red flash 0..1 after a burn
    this.best = Game.loadBest();
    // Seed words: short common words whose letters the rain drips onto the
    // board, so a real word is always formable. The current seed word is
    // shown as a hint in the HUD.
    this.seedPool = [...WORDS].filter((w) => w.length >= 3 && w.length <= 5);
    this.pickSeedWord();
  }

  pickSeedWord() {
    this.seedWord = this.seedPool[Math.floor(this.rng() * this.seedPool.length)];
    this.seedIndex = 0;
  }

  static loadBest() {
    try {
      return parseInt(window.localStorage.getItem("letterfall-best") || "0", 10) || 0;
    } catch (_) {
      return 0;
    }
  }

  static saveBest(v) {
    try {
      window.localStorage.setItem("letterfall-best", String(v));
    } catch (_) { /* storage unavailable — best lives in memory only */ }
  }

  fallSpeed() {
    return 42 + (this.level - 1) * 13; // px/s, rises each level
  }

  spawnInterval() {
    return Math.max(0.55, 1.15 - (this.level - 1) * 0.09); // seconds between drops
  }

  start() {
    this.reset();
    this.phase = "playing";
    // Open with the seed word's letters already on the board, so the player
    // can spell a real word in the first seconds.
    this.dropSeedLetters();
  }

  // Places the current seed word's letters on the board at staggered heights,
  // so the hint word is immediately spellable (used at start and whenever a
  // new seed word is picked after banking the old one).
  dropSeedLetters() {
    const letters = this.seedWord.toUpperCase().split("");
    for (let i = 0; i < letters.length; i++) {
      const t = this.spawnTile(-60 - i * 70, letters[i]);
      if (t) t.y = 40 + i * 62;
    }
  }

  spawnTile(y = -TILE_H - 8, forced = null) {
    if (this.tiles.length >= 26) return null;
    // Prefer the least crowded column so the rain stays readable.
    const counts = new Array(COLS).fill(0);
    for (const t of this.tiles) if (!t.held) counts[t.col]++;
    const min = Math.min(...counts);
    const open = counts.map((c, i) => (c === min ? i : -1)).filter((i) => i >= 0);
    const col = open[Math.floor(this.rng() * open.length)];
    // Most drops are the next letter of the seed word, so a real word is
    // always taking shape on the board; the rest are random rain. When the
    // seed word's letters are all out, its letters cycle again — the hint
    // word stays put until the player banks it (see submitWord).
    let letter = forced;
    if (!letter) {
      if (this.seedWord && this.seedIndex < this.seedWord.length && this.rng() < 0.7) {
        letter = this.seedWord[this.seedIndex++].toUpperCase();
        if (this.seedIndex >= this.seedWord.length) this.seedIndex = 0;
      }
    } else if (
      this.seedWord && this.seedIndex < this.seedWord.length &&
      letter === this.seedWord[this.seedIndex].toUpperCase()
    ) {
      // A forced seed letter counts toward the seed word's progress.
      this.seedIndex++;
      if (this.seedIndex >= this.seedWord.length) this.seedIndex = 0;
    }
    const tile = makeTile(this.rng, col, y, letter);
    tile.vy = this.fallSpeed();
    this.tiles.push(tile);
    return tile;
  }

  update(dt) {
    if (this.phase !== "playing") return;
    this.elapsed += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2);

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTile();
      this.spawnTimer = this.spawnInterval();
    }

    const speed = this.fallSpeed();
    const burned = [];
    for (const t of this.tiles) {
      if (t.held) continue; // held tiles freeze — they cannot burn in the tray
      t.vy = speed;
      t.y += t.vy * dt;
      if (t.y + TILE_H >= DANGER_Y) burned.push(t);
    }
    for (const t of burned) this.burnTile(t);

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.y -= 42 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  burnTile(tile) {
    this.tiles = this.tiles.filter((t) => t.id !== tile.id);
    this.lives -= 1;
    this.burns += 1;
    this.combo = 0; // a burn breaks the combo
    this.shake = 1;
    this.flash = 1;
    this.addFloater(tile.x + TILE_W / 2, DANGER_Y - 30, "-1 LIFE", "#f87171");
    if (this.lives <= 0) this.gameOver();
  }

  // --- tray / word building -----------------------------------------------
  trayWord() {
    return this.tray.map((t) => t.letter).join("");
  }

  typeLetter(ch) {
    if (this.phase !== "playing") return false;
    const letter = ch.toUpperCase();
    // Take the lowest matching falling tile (closest to the danger line).
    let best = null;
    for (const t of this.tiles) {
      if (t.held || t.letter !== letter) continue;
      if (!best || t.y > best.y) best = t;
    }
    if (!best) return false;
    best.held = true;
    this.tray.push(best);
    return true;
  }

  clickTileAt(px, py) {
    if (this.phase !== "playing") return false;
    // Topmost tile under the point (last drawn = lowest on screen wins).
    for (let i = this.tiles.length - 1; i >= 0; i--) {
      const t = this.tiles[i];
      if (t.held) continue;
      if (px >= t.x && px <= t.x + TILE_W && py >= t.y && py <= t.y + TILE_H) {
        t.held = true;
        this.tray.push(t);
        return true;
      }
    }
    return false;
  }

  backspace() {
    const t = this.tray.pop();
    if (t) t.held = false;
    return !!t;
  }

  clearTray() {
    for (const t of this.tray) t.held = false;
    this.tray = [];
  }

  submitWord() {
    if (this.phase !== "playing") return { ok: false, reason: "not-playing" };
    const word = this.trayWord();
    if (word.length < 3) {
      this.shake = 0.6;
      return { ok: false, reason: "too-short", word };
    }
    if (!isWord(word)) {
      this.shake = 0.6;
      this.addFloater(PLAY_W / 2, 120, `"${word}" is not a word`, "#fca5a5");
      return { ok: false, reason: "not-a-word", word };
    }
    this.combo += 1;
    const points = scoreWord(word, this.combo);
    this.score += points;
    this.levelProgress += points;
    if (!this.bestWord || points > this.bestWord.points) {
      this.bestWord = { word, points };
    }
    this.wordsBanked.push({ word, points });
    // Banking the hint word advances the hint to a fresh word, and its
    // letters drop onto the board right away so the next word is spellable.
    if (word.toLowerCase() === this.seedWord) {
      this.pickSeedWord();
      this.dropSeedLetters();
    }
    // Pop the banked tiles with a burst of particles.
    for (const t of this.tray) {
      this.burst(t.x + TILE_W / 2, t.y + TILE_H / 2, t.letter);
      this.tiles = this.tiles.filter((x) => x.id !== t.id);
    }
    this.tray = [];
    this.addFloater(PLAY_W / 2, 120, `+${points}  ${word}`, "#fde68a");
    if (this.levelProgress >= POINTS_PER_LEVEL) {
      this.levelProgress -= POINTS_PER_LEVEL;
      this.level += 1;
      this.lives = Math.min(MAX_LIVES, this.lives + 1);
      this.addFloater(PLAY_W / 2, 170, `LEVEL ${this.level} — rain gets faster!`, "#38bdf8");
    }
    return { ok: true, word, points, combo: this.combo };
  }

  // --- effects -------------------------------------------------------------
  burst(x, y, letter) {
    const colors = ["#fde68a", "#38bdf8", "#86efac", "#fca5a5", "#e2e8f0"];
    for (let i = 0; i < 14; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 60 + this.rng() * 180;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        life: 0.5 + this.rng() * 0.5,
        size: 3 + this.rng() * 5,
        color: colors[i % colors.length],
      });
    }
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 1.4 });
  }

  pause() {
    if (this.phase === "playing") this.phase = "paused";
  }

  resume() {
    if (this.phase === "paused") this.phase = "playing";
  }

  gameOver() {
    this.phase = "over";
    this.clearTray();
    if (this.score > this.best) {
      this.best = this.score;
      Game.saveBest(this.score);
    }
  }
}
