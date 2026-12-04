// Keyboard + mouse + button wiring for Letterfall.
// All game mutations go through the engine; this file only routes events.
import { PLAY_W, PLAY_H } from "./engine.js";

export function wireInput(game, els, hooks) {
  function afterAction() {
    if (hooks.onHUD) hooks.onHUD();
  }

  function doSubmit() {
    const res = game.submitWord();
    if (hooks.onSubmit) hooks.onSubmit(res);
    afterAction();
  }

  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    // Escape pauses/resumes. (P is not a pause key: it is a letter the
    // player types, so binding it would swallow a real word letter.)
    if (k === "Escape") {
      if (game.phase === "playing") {
        game.pause();
        if (hooks.onPhase) hooks.onPhase();
      } else if (game.phase === "paused") {
        game.resume();
        if (hooks.onPhase) hooks.onPhase();
      }
      afterAction();
      return;
    }
    if (game.phase === "menu" && (k === "Enter" || k === " ")) {
      game.start();
      if (hooks.onPhase) hooks.onPhase();
      afterAction();
      return;
    }
    if (game.phase === "over" && k === "Enter") {
      game.start();
      if (hooks.onPhase) hooks.onPhase();
      afterAction();
      return;
    }
    if (game.phase !== "playing") return;
    if (/^[a-zA-Z]$/.test(k)) {
      game.typeLetter(k);
      afterAction();
    } else if (k === "Backspace") {
      e.preventDefault();
      game.backspace();
      afterAction();
    } else if (k === "Enter") {
      doSubmit();
    }
  });

  els.canvas.addEventListener("click", (e) => {
    if (game.phase !== "playing") return;
    const rect = els.canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * PLAY_W;
    const py = ((e.clientY - rect.top) / rect.height) * PLAY_H;
    if (game.clickTileAt(px, py)) afterAction();
  });

  els.startBtn.addEventListener("click", () => {
    game.start();
    if (hooks.onPhase) hooks.onPhase();
    afterAction();
  });
  els.againBtn.addEventListener("click", () => {
    game.start();
    if (hooks.onPhase) hooks.onPhase();
    afterAction();
  });
  els.resumeBtn.addEventListener("click", () => {
    game.resume();
    if (hooks.onPhase) hooks.onPhase();
    afterAction();
  });
  els.submitBtn.addEventListener("click", doSubmit);
  els.clearBtn.addEventListener("click", () => {
    game.clearTray();
    afterAction();
  });
  els.pauseBtn.addEventListener("click", () => {
    if (game.phase === "playing") game.pause();
    else if (game.phase === "paused") game.resume();
    if (hooks.onPhase) hooks.onPhase();
    afterAction();
  });
}
