// Letterfall bootstrap — wires the engine, renderer, input and DOM HUD,
// runs the animation loop, and exposes a playtest hook (window.__letterfall).
import { Game, POINTS_PER_LEVEL } from "./engine.js";
import { draw } from "./render.js";
import { wireInput } from "./input.js";
import { isWord } from "./words.js";
import { isRare } from "./letters.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const els = {
  canvas,
  score: document.getElementById("score"),
  best: document.getElementById("best"),
  level: document.getElementById("level"),
  lives: document.getElementById("lives"),
  combo: document.getElementById("combo"),
  levelfill: document.getElementById("levelfill"),
  wordbox: document.getElementById("wordbox"),
  valid: document.getElementById("valid"),
  foundList: document.getElementById("foundList"),
  overlayStart: document.getElementById("overlayStart"),
  overlayOver: document.getElementById("overlayOver"),
  overlayPause: document.getElementById("overlayPause"),
  finalScore: document.getElementById("finalScore"),
  finalStats: document.getElementById("finalStats"),
  toast: document.getElementById("toast"),
  startBtn: document.getElementById("startBtn"),
  againBtn: document.getElementById("againBtn"),
  resumeBtn: document.getElementById("resumeBtn"),
  submitBtn: document.getElementById("submitBtn"),
  clearBtn: document.getElementById("clearBtn"),
  pauseBtn: document.getElementById("pauseBtn"),
  hint: document.getElementById("hint"),
};

const game = new Game();
window.__letterfall = game; // playtest hook: drive and inspect the game from tests

let toastTimer = null;
function showToast(text, ms = 1300) {
  els.toast.textContent = text;
  els.toast.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), ms);
}

function syncOverlays() {
  els.overlayStart.classList.toggle("hidden", game.phase !== "menu");
  els.overlayPause.classList.toggle("hidden", game.phase !== "paused");
  const over = game.phase === "over";
  els.overlayOver.classList.toggle("hidden", !over);
  if (over) {
    els.finalScore.textContent = String(game.score);
    const bw = game.bestWord ? `"${game.bestWord.word}" (+${game.bestWord.points})` : "—";
    els.finalStats.textContent =
      `Best word ${bw} · Words banked ${game.wordsBanked.length} · Level reached ${game.level}`;
  }
}

const cache = {};
function setText(el, key, value) {
  if (cache[key] !== value) {
    cache[key] = value;
    el.textContent = value;
  }
}

function updateHUD() {
  setText(els.score, "score", String(game.score));
  setText(els.best, "best", String(Math.max(game.best, game.score)));
  setText(els.level, "level", String(game.level));
  setText(els.lives, "lives", "♥".repeat(Math.max(0, game.lives)) || "—");
  setText(els.combo, "combo", `×${Math.min(3, 1 + 0.25 * Math.max(0, game.combo - 1)).toFixed(2).replace(/\.?0+$/, "")}`);
  const pct = Math.min(100, Math.round((game.levelProgress / POINTS_PER_LEVEL) * 100));
  if (cache.levelPct !== pct) {
    cache.levelPct = pct;
    els.levelfill.style.width = pct + "%";
  }

  // Tray chips.
  const word = game.trayWord();
  if (cache.tray !== word) {
    cache.tray = word;
    els.wordbox.innerHTML = "";
    if (word.length === 0) {
      const span = document.createElement("span");
      span.className = "empty";
      span.textContent = "Type letters to build a word…";
      els.wordbox.appendChild(span);
    } else {
      for (const t of game.tray) {
        const chip = document.createElement("span");
        chip.className = "chip" + (isRare(t.letter) ? " rare" : "");
        chip.textContent = t.letter;
        els.wordbox.appendChild(chip);
      }
    }
  }

  // Validity badge.
  let badge, cls;
  if (word.length < 3) {
    badge = word.length === 0 ? "—" : `need ${3 - word.length} more letter${3 - word.length === 1 ? "" : "s"}`;
    cls = "";
  } else if (isWord(word)) {
    badge = "✓ REAL WORD — press Enter";
    cls = "ok";
  } else {
    badge = "not a word yet";
    cls = "no";
  }
  if (cache.badge !== badge) {
    cache.badge = badge;
    els.valid.textContent = badge;
    els.valid.className = cls;
  }

  // Words banked ticker (last 8).
  const found = game.wordsBanked.slice(-8).map((w) => `<b>${w.word}</b> +${w.points}`).join(" · ");
  const foundHtml = found || "Nothing yet — bank your first word!";
  if (cache.found !== foundHtml) {
    cache.found = foundHtml;
    els.foundList.innerHTML = foundHtml;
  }

  // Seed-word hint: the word the rain is spelling right now.
  const hint = game.phase === "playing" && game.seedWord
    ? `Hint: the letters of ${game.seedWord.toUpperCase()} are raining down — catch them before they burn.`
    : "Tip: 3+ letters make a word. Green tray = a real word. Watch the red line — tiles below it burn a life.";
  if (cache.hint !== hint) {
    cache.hint = hint;
    els.hint.textContent = hint;
  }
}

let lastBurns = 0;
let lastBanked = 0;
let lastLevel = 1;
function watchEvents() {
  if (game.burns > lastBurns) {
    lastBurns = game.burns;
    showToast(game.lives > 0 ? "BURNED! −1 LIFE" : "GAME OVER");
  }
  if (game.wordsBanked.length > lastBanked) {
    const w = game.wordsBanked[game.wordsBanked.length - 1];
    lastBanked = game.wordsBanked.length;
    showToast(`+${w.points}  ${w.word}`);
  }
  if (game.level > lastLevel) {
    lastLevel = game.level;
    showToast(`LEVEL ${game.level}!`);
  }
  if (game.phase === "menu") {
    lastBurns = 0;
    lastBanked = 0;
    lastLevel = 1;
  }
}

wireInput(game, els, {
  onHUD: updateHUD,
  onPhase: syncOverlays,
  onSubmit: (res) => {
    if (!res.ok && res.reason === "not-a-word") showToast(`"${res.word}" is not a word`);
    if (!res.ok && res.reason === "too-short") showToast("Too short — need 3+ letters");
  },
});

syncOverlays();
updateHUD();

// Auto-start for screenshots / deterministic playtests: ?autostart=1 (+ ?seed=N).
try {
  const params = new URLSearchParams(window.location.search);
  if (params.get("autostart") === "1") {
    game.start();
    syncOverlays();
  }
} catch (_) { /* ignore */ }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  draw(ctx, game);
  updateHUD();
  watchEvents();
  syncOverlays();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
