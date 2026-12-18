# Duel Senja — Duel Kartu Melawan Penjaga Senja

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) [![rank](https://make.fun/badge/best-card-game-20261218-0000/logs-id/duel-senja-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) [![reward](https://make.fun/badge/best-card-game-20261218-0000/logs-id/duel-senja-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Duel Senja** ("Dusk Duel") is a complete dueling card game against AI
guardians of the sunset. Play creatures and spells with mana, build a
board, attack the opposing hero, and climb a three-opponent ladder —
Penjaga Gerbang → Ratu Bayang → Penjaga Senja — before the night wins.

![Duel Senja](screenshots/1-duel-table.jpg)

## Features

- 🃏 **25 unique cards** — creatures of six elements (Api 🔥, Air 💧,
  Tanah 🌿, Petir ⚡, Bayang 🌙, Cahaya ☀️) plus spells: Panah Api,
  Badai Petir (AoE), Meteor Senja, Embun Penyembuh, Perisai Cahaya,
  Bisikan Angin (draw). Every card shows its mana cost, element,
  attack/health and rarity frame (umum / langka / epik / legenda).
- ⚔️ **Keyword abilities** — 🛡️ Penjaga (taunt), 💨 Kilat (charge),
  ☠️ Bisa (venom), 🌵 Duri (thorns), 🩸 Hisap (lifesteal).
- 💧 **Mana system** — grows each turn to 10, costs 1–9 from Kunang
  Senja up to Dewi Senja; playable cards glow green, unaffordable grey.
- 🪜 **Three AI opponents** with rising life totals (24/30/36) and
  smarter play: they trade into your board, respect guards, hold AoE
  for value and finish with burn. Beating one unlocks the next
  (persisted in `localStorage`, best score too).
- 🔥 **Combo & score** — actions chained in one turn raise a score
  multiplier up to ×2.5; damage, kills, cards played and turns are
  tracked in the HUD, the duel log and the win/loss screens (with
  ⭐ star rating on a win).
- 🎨 **Twilight table** — gradient sunset arena, starfield and drifting
  embers on canvas, glowing ready attackers, floating damage numbers,
  screen shake, hover tooltips explaining every card.
- 🔊 **Synthesized sound** — WebAudio effects for draws, plays, attacks,
  spells, heals, wins and losses; no audio files.

## How to play

- 🖱️ **Click** a glowing card in your hand to play it (damage spells
  then ask for a target — click an enemy creature or hero).
- ⚔️ **Click** one of your glowing creatures, then click its target.
  Enemy 🛡️ Penjaga creatures must be attacked first. Creatures sleep
  (💤) the turn they are played unless they have 💨 Kilat.
- ⏭️ **Akhiri Giliran** ends your turn; the AI plays and attacks.
- Reduce the opposing hero's ❤️ life to 0 before yours reaches 0.
  Shields absorb damage first; an empty deck fatigues you.

Keyboard: `1`–`7` play a hand card · `Space` end turn · `Esc` cancel
selection · `M` mute · `R` restart · `Enter` start/advance.

## Run it

Static files, no build step, no network. Serve the `game/` folder with
any static server and open it in a desktop browser:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Screenshot staging (real game state, played forward):
`?shot=table`, `?shot=title`, `?shot=win`, `?shot=loss`.

## Layout

- `game/index.html` — page, HUD, table styling, overlays
- `game/src/main.js` — game state, turn flow, combat, AI, rendering,
  input, effects, screenshot staging
- `game/src/cards.js` — elements, keywords, the 25-card pool,
  opponents, deck building
- `game/src/audio.js` — WebAudio synthesized sound effects
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`,
  writes `dossier.json` via `vendor/makefun-game.ts`)
- `screenshots/` — real browser renders of the game

## License

MIT — see [LICENSE](LICENSE).
