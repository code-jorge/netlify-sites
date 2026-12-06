# The River

A 2-player card game played against a bot. Built with React + Vite.

## Run locally

```
npm install
npm run dev
```

## Build

```
npm run build
```

The site is output to `dist/`. `netlify.toml` already sets the build command and publish folder, so a Netlify deploy needs no extra settings.

## Files

- `src/game.js`: deck, constants and scoring rules
- `src/bot.js`: bot placement (the "balanced" strategy) and claiming (including steals and throws)
- `src/App.jsx`: game flow, match tracking and screen
- `src/RulesDialog.jsx`: the "How to play" modal
- `src/Card.jsx`: card and symbol drawings
- `src/styles.css`: styles

## Rules in short

60 cards (numbers 1-5, 4 colors, 3 symbols). Each player has 3 cards. Over 7 turns a river card is flipped and both players may place one card face down beside it, at the same time. At counting, each card claims number, color or symbol, each type once per game. Number 5, color 4, symbol 3; the 6th and 7th river cards add +1 and +2. In a contest the rarer type wins and scores +2 (number beats color, color beats symbol); the same type washes both cards away; an invalid card always loses.

Games add up to a match played to 35. Match totals only change when a game ends, and when someone reaches 35 the higher total wins; equal totals are a tie. The match total is kept in `localStorage`, so it survives a reload. The full rules are in the in-game "How to play" dialog (`src/RulesDialog.jsx`).
