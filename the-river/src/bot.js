import { TYPES, RANK, RIVER_LEN, matches, points, scoreSlot } from './game.js'

// Most cards that can hold distinct valid claims at once.
function maxMatch(cards, used = new Set()) {
  if (!cards.length) return 0
  const [{ card, river }, ...rest] = cards
  let best = maxMatch(rest, used)
  for (const t of matches(card, river)) {
    if (!used.has(t)) {
      const u = new Set(used)
      u.add(t)
      best = Math.max(best, 1 + maxMatch(rest, u))
    }
  }
  return best
}

// Best score the bot can still make from its later cards.
function bestOwn(items, used) {
  if (!items.length) return 0
  const [{ card, river, slot }, ...rest] = items
  let best = bestOwn(rest, used)
  for (const t of matches(card, river)) {
    if (!used.has(t)) {
      const u = new Set(used)
      u.add(t)
      best = Math.max(best, points(t, slot) + bestOwn(rest, u))
    }
  }
  return best
}

/**
 * Placement: the "balanced" strategy, the strongest in simulation.
 * Takes a number match any time, a symbol from the 2nd river card on,
 * a color only near the end, and always plays when it must to use its cards.
 */
export function botPlace(game) {
  const slot = game.turn
  const river = game.river[slot]
  const hand = game.hands.bot
  const placed = game.placed.bot
    .map((card, i) => (card ? { card, river: game.river[i] } : null))
    .filter(Boolean)
  const base = maxMatch(placed)
  const options = []
  for (const card of hand) {
    const withCard = [...placed, { card, river }]
    if (maxMatch(withCard) !== base + 1) continue
    const ranks = matches(card, river)
      .filter((t) => 1 + maxMatch(placed, new Set([t])) === base + 1)
      .map((t) => RANK[t])
    if (ranks.length) options.push({ card, rank: Math.max(...ranks) })
  }
  if (!options.length) return null
  options.sort((a, b) => b.rank - a.rank)
  const best = options[0]
  const forced = hand.length >= RIVER_LEN - slot
  if (forced || best.rank === 2 || (best.rank === 1 && slot >= 1) || slot >= RIVER_LEN - 2) return best.card
  return null
}

/**
 * Claim at counting. The bot cannot see the player's claim; it guesses the player
 * claims their rarest available match, then picks the claim (valid, a steal, or a throw)
 * that maximises its lead over the rest of the river.
 */
export function botClaim(game, slot) {
  const card = game.placed.bot[slot]
  if (!card) return null
  const river = game.river[slot]
  const used = new Set(game.used.bot)
  const free = TYPES.filter((t) => !used.has(t))
  if (!free.length) return null

  const pCard = game.placed.player[slot]
  let pPred = { present: false }
  if (pCard) {
    const pUsed = new Set(game.used.player)
    const pValid = matches(pCard, river).filter((t) => !pUsed.has(t))
    pPred = pValid.length
      ? { present: true, type: pValid.sort((a, b) => RANK[b] - RANK[a])[0], valid: true }
      : { present: true, type: null, valid: false }
  }

  const future = []
  for (let s = slot + 1; s < RIVER_LEN; s++) {
    if (game.placed.bot[s]) future.push({ card: game.placed.bot[s], river: game.river[s], slot: s })
  }

  const myMatches = matches(card, river)
  let best = null
  for (const t of free) {
    const valid = myMatches.includes(t)
    const r = scoreSlot(pPred, { present: true, type: t, valid }, slot)
    const u = new Set(used)
    u.add(t)
    const value = r.bot - r.player + bestOwn(future, u)
    const tieBreak = (valid ? 10 : 0) + RANK[t]
    if (!best || value > best.value || (value === best.value && tieBreak > best.tieBreak)) {
      best = { type: t, valid, value, tieBreak }
    }
  }
  return { type: best.type, valid: best.valid }
}
