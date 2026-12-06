export const NUMBERS = [1, 2, 3, 4, 5]
export const COLORS = ['black', 'red', 'blue', 'purple']
export const SYMBOLS = ['triangle', 'circle', 'rhombus']
// Ordered rarest first: a number matches 1 river card in 5, a color 1 in 4, a symbol 1 in 3.
export const TYPES = ['number', 'color', 'symbol']
export const RANK = { symbol: 0, color: 1, number: 2 }
export const VAL = { symbol: 3, color: 4, number: 5 }
export const BONUS = [0, 0, 0, 0, 0, 1, 2]
export const WIN = 2
export const RIVER_LEN = 7
export const HAND = 3
export const TARGET = 35

// A match is a series of games. Totals only change when a game ends.
export const newMatch = () => ({ player: 0, bot: 0, games: 0 })

export const recordGame = (match, scores) => ({
  player: match.player + scores.player,
  bot: match.bot + scores.bot,
  games: match.games + 1,
})

// null while the match is still on; otherwise 'player', 'bot' or 'tie'.
export function matchWinner(match) {
  if (match.player < TARGET && match.bot < TARGET) return null
  if (match.player > match.bot) return 'player'
  if (match.bot > match.player) return 'bot'
  return 'tie'
}

export function makeDeck() {
  const deck = []
  for (const number of NUMBERS)
    for (const symbol of SYMBOLS)
      for (const color of COLORS) deck.push({ id: `${number}-${symbol}-${color}`, number, symbol, color })
  return deck
}

export function shuffle(arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function matches(card, river) {
  if (!card || !river) return []
  return TYPES.filter((t) => card[t] === river[t])
}

export const points = (type, slot) => VAL[type] + BONUS[slot]

/**
 * Score one river card.
 * p / b: { present, type, valid } for player and bot.
 * Returns { player, bot, contest, outcome }.
 */
export function scoreSlot(p, b, slot) {
  const pv = p.present && p.valid
  const bv = b.present && b.valid
  if (p.present && b.present) {
    if (pv && bv) {
      if (RANK[p.type] > RANK[b.type]) return { player: points(p.type, slot) + WIN, bot: 0, contest: true, outcome: 'player' }
      if (RANK[p.type] < RANK[b.type]) return { player: 0, bot: points(b.type, slot) + WIN, contest: true, outcome: 'bot' }
      return { player: 0, bot: 0, contest: true, outcome: 'wash' }
    }
    if (pv) return { player: points(p.type, slot) + WIN, bot: 0, contest: true, outcome: 'player' }
    if (bv) return { player: 0, bot: points(b.type, slot) + WIN, contest: true, outcome: 'bot' }
    return { player: 0, bot: 0, contest: true, outcome: 'none' }
  }
  return {
    player: pv ? points(p.type, slot) : 0,
    bot: bv ? points(b.type, slot) : 0,
    contest: false,
    outcome: pv ? 'player' : bv ? 'bot' : 'none',
  }
}

export function newGame() {
  const deck = shuffle(makeDeck())
  const hands = { player: deck.splice(0, HAND), bot: deck.splice(0, HAND) }
  const river = [deck.shift()]
  return {
    deck,
    hands,
    river,
    placed: { player: Array(RIVER_LEN).fill(null), bot: Array(RIVER_LEN).fill(null) },
    phase: 'place',
    turn: 0,
    countSlot: -1,
    used: { player: [], bot: [] },
    results: Array(RIVER_LEN).fill(null),
    revealed: Array(RIVER_LEN).fill(false),
    scores: { player: 0, bot: 0 },
    awaitingNext: false,
  }
}
