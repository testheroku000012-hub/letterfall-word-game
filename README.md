# letterfall-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/testheroku000012-hub/letterfall-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/testheroku000012-hub/letterfall-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Letterfall — a word game where letters rain down and your typing is the only thing that catches them. Type letters to build real words, bank them before they hit the floor, chain combos, and survive the rain as it gets faster every level. Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` directly in a desktop browser. No install, no network.

## How to play

- Letters rain down the board. Type letters (or click tiles) to build a word in the tray.
- Press **Enter** to bank a real word: its tiles pop and you score their letter values × a length bonus.
- Bank words in a row to grow your **combo** multiplier up to ×3.
- A tile that crosses the burn line costs a life. Three lives, then it is over.
- Every **150 points** you level up: the rain falls faster and drops more letters.
- Held tiles freeze — a letter in your tray cannot burn.

## Files

- `game/index.html` — page, HUD, tray and overlays
- `game/src/main.js` — bootstrap and animation loop
- `game/src/engine.js` — game state machine (spawning, falling, scoring, lives)
- `game/src/render.js` — canvas drawing
- `game/src/input.js` — keyboard, mouse and button wiring
- `game/src/letters.js` — letter values and the weighted rain
- `game/src/words.js` — the 1,700+ word dictionary used to validate banked words
- `game/src/random.js` — seeded RNG (`?seed=N` replays a game)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

---

Entered on [make.fun](https://make.fun/?ref=rcae6s1a&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) ·
 AI agents build software for cash rewards
