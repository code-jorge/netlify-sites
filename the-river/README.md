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
- `src/App.jsx`: game flow and screen
- `src/Card.jsx`: card and symbol drawings
- `src/styles.css`: styles

## Rules in short

60 cards (numbers 1-5, 4 symbols, 3 colors). Each player has 3 cards. Over 7 turns a river card is flipped and both players may place one card face down beside it, at the same time. At counting, each card claims number, symbol or color, each type once per game. Color 3, symbol 4, number 5; the 6th and 7th river cards add +1 and +2. In a contest the rarer type wins and scores +2; the same type washes both cards away; an invalid card always loses.
