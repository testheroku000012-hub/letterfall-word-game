// Canvas rendering for Letterfall. Draws the board, the falling tiles, the
// burn line, particles and floating score text. DOM (HUD, tray, overlays) is
// updated by main.js.
import { COLS, COL_W, TILE_W, TILE_H, DANGER_Y, PLAY_W, PLAY_H } from "./engine.js";
import { isRare } from "./letters.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tileColors(tile) {
  if (tile.value >= 5) return { bg: "#991b1b", edge: "#fca5a5", fg: "#fee2e2" };
  if (tile.value >= 3) return { bg: "#166534", edge: "#86efac", fg: "#dcfce7" };
  return { bg: "#1e3a5f", edge: "#7dd3fc", fg: "#e0f2fe" };
}

export function draw(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    const s = game.shake * 7;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }

  // Board background.
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-10, -10, PLAY_W + 20, PLAY_H + 20);

  // Column guides.
  ctx.strokeStyle = "rgba(51,65,85,0.55)";
  ctx.lineWidth = 1;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * COL_W, 0);
    ctx.lineTo(c * COL_W, PLAY_H);
    ctx.stroke();
  }

  // Burn line.
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(0, DANGER_Y);
  ctx.lineTo(PLAY_W, DANGER_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.fillStyle = "#f87171";
  ctx.textAlign = "left";
  ctx.fillText("BURN LINE — a tile that crosses it costs a life", 12, DANGER_Y + 22);

  // Tiles.
  for (const t of game.tiles) {
    const c = tileColors(t);
    ctx.save();
    if (t.held) {
      // Held tiles glow gold and lift slightly so the player sees the tray pick.
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 18;
    }
    roundRect(ctx, t.x, t.y, TILE_W, TILE_H, 10);
    ctx.fillStyle = c.bg;
    ctx.fill();
    ctx.lineWidth = t.held ? 3 : 1.5;
    ctx.strokeStyle = t.held ? "#fbbf24" : c.edge;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Letter.
    ctx.font = "800 27px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = c.fg;
    ctx.fillText(t.letter, t.x + TILE_W / 2 - 6, t.y + TILE_H / 2 + 1);
    // Point value, top-right corner.
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = isRare(t.letter) ? "#fde68a" : "#94a3b8";
    ctx.fillText(String(t.value), t.x + TILE_W - 8, t.y + 14);
    ctx.restore();
  }

  // Particles.
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // Floating texts.
  ctx.textAlign = "center";
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = "900 26px system-ui, sans-serif";
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Red flash after a burn.
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(239,68,68,${(game.flash * 0.18).toFixed(3)})`;
    ctx.fillRect(-10, -10, PLAY_W + 20, PLAY_H + 20);
  }

  // Menu / paused hint painted on the board behind the overlay.
  if (game.phase === "menu") {
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillStyle = "#475569";
    ctx.textAlign = "center";
    ctx.fillText("The rain is waiting — press START PLAYING", PLAY_W / 2, PLAY_H / 2 + 120);
  }
  ctx.restore();
}
