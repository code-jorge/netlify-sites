import React, { useEffect, useState } from 'react'
import Card from './Card.jsx'
import RulesDialog from './RulesDialog.jsx'
import {
  newGame,
  matches,
  scoreSlot,
  points,
  TYPES,
  RIVER_LEN,
  BONUS,
  TARGET,
  newMatch,
  recordGame,
  matchWinner,
} from './game.js'
import { botPlace, botClaim } from './bot.js'

const MATCH_KEY = 'the-river:match'

// The match total survives reloads. A finished match starts fresh.
function loadMatch() {
  try {
    const m = JSON.parse(localStorage.getItem(MATCH_KEY))
    if (m && [m.player, m.bot, m.games].every(Number.isFinite) && !matchWinner(m)) return m
  } catch {
    // Storage unavailable or corrupt: start a new match.
  }
  return newMatch()
}

const TYPE_LABEL = { number: 'Number', symbol: 'Symbol', color: 'Color' }
const clone = (g) => structuredClone(g)

function hasCard(g, s) {
  return !!(g.placed.player[s] || g.placed.bot[s])
}

function enterSlot(g, from) {
  let s = from
  while (s < RIVER_LEN && !hasCard(g, s)) s++
  if (s >= RIVER_LEN) {
    g.phase = 'over'
    g.countSlot = -1
    g.awaitingNext = false
    return g
  }
  g.countSlot = s
  g.revealed[s] = true
  g.awaitingNext = false
  const pCard = g.placed.player[s]
  const pFree = TYPES.filter((t) => !g.used.player.includes(t))
  if (!pCard || !pFree.length) return resolve(g, null)
  return g
}

function resolve(g, playerType) {
  const s = g.countSlot
  const river = g.river[s]
  const pCard = g.placed.player[s]
  const bCard = g.placed.bot[s]
  const bot = botClaim(g, s)
  const p = pCard
    ? { present: true, type: playerType, valid: !!playerType && matches(pCard, river).includes(playerType) }
    : { present: false }
  const b = bCard ? (bot ? { present: true, ...bot } : { present: true, type: null, valid: false }) : { present: false }
  const r = scoreSlot(p, b, s)
  if (p.present && p.type) g.used.player.push(p.type)
  if (b.present && b.type) g.used.bot.push(b.type)
  g.scores.player += r.player
  g.scores.bot += r.bot
  g.results[s] = { ...r, p, b }
  g.awaitingNext = true
  return g
}

function place(g, cardId) {
  const s = g.turn
  const botCard = botPlace(g)
  if (cardId) {
    const i = g.hands.player.findIndex((c) => c.id === cardId)
    g.placed.player[s] = g.hands.player.splice(i, 1)[0]
  }
  if (botCard) {
    g.hands.bot = g.hands.bot.filter((c) => c.id !== botCard.id)
    g.placed.bot[s] = botCard
  }
  if (s < RIVER_LEN - 1) {
    g.turn = s + 1
    g.river.push(g.deck.shift())
    return g
  }
  g.phase = 'count'
  return enterSlot(g, 0)
}

function claimWords(who, d) {
  if (!d.present) return null
  if (!d.type) return `${who} had no claim left`
  return d.valid ? `${who} claimed ${d.type}` : `${who} misclaimed ${d.type}`
}

function resultText(res) {
  const parts = [claimWords('You', res.p), claimWords('The bot', res.b)].filter(Boolean)
  const lead = parts.join(', ') + '.'
  let tail
  if (res.contest) {
    tail = {
      player: `You win the contest: +${res.player}.`,
      bot: `The bot wins the contest: +${res.bot}.`,
      wash: 'Same type, so both cards wash away.',
      none: 'Neither card is valid.',
    }[res.outcome]
  } else {
    tail = { player: `+${res.player} for you.`, bot: `+${res.bot} for the bot.`, none: 'No points.' }[res.outcome]
  }
  return `${lead} ${tail}`
}

function matchText(card, river) {
  const m = matches(card, river)
  if (!m.length) return 'No match'
  return m.map((t) => TYPE_LABEL[t]).join(' + ')
}

function ClaimPills({ used, who }) {
  return (
    <div className="pills" aria-label={`${who} claims used`}>
      <span className="pills__who">{who}</span>
      {TYPES.map((t) => (
        <span key={t} className={`pill ${used.includes(t) ? 'is-used' : ''}`}>
          {TYPE_LABEL[t]}
        </span>
      ))}
    </div>
  )
}

function MatchSide({ who, total, current, side, live }) {
  const pct = Math.min(100, (total / TARGET) * 100)
  return (
    <div className={`match-side match-side--${side}`}>
      <div className="match-side__row">
        <span className="match-side__who">{who}</span>
        <strong className="match-side__total">{total}</strong>
        {live && <span className="match-side__game">+{current} this game</span>}
      </div>
      <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={TARGET} aria-valuenow={total} aria-label={`${who}: ${total} of ${TARGET}`}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function App() {
  const [game, setGame] = useState(newGame)
  const [match, setMatch] = useState(loadMatch)
  const [selected, setSelected] = useState(null)
  const [rulesOpen, setRulesOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(MATCH_KEY, JSON.stringify(match))
    } catch {
      // Private mode or full storage: the match just won't survive a reload.
    }
  }, [match])

  const update = (fn) => {
    const next = fn(clone(game))
    setGame(next)
    // The match total only moves once a game is over.
    if (game.phase !== 'over' && next.phase === 'over') setMatch((m) => recordGame(m, next.scores))
  }
  const winner = matchWinner(match)
  const s = game.phase === 'place' ? game.turn : game.countSlot
  const currentRiver = game.river[game.turn]

  const onPlace = (id) => {
    update((g) => place(g, id))
    setSelected(null)
  }
  const nextGame = () => {
    if (winner) setMatch(newMatch())
    setGame(newGame())
    setSelected(null)
  }

  const lastSlotWithCard = (() => {
    for (let i = RIVER_LEN - 1; i >= 0; i--) if (hasCard(game, i)) return i
    return -1
  })()

  let status = null
  let controls = null
  if (game.phase === 'place') {
    const sel = game.hands.player.find((c) => c.id === selected)
    status = (
      <p>
        River card {game.turn + 1} of {RIVER_LEN}
        {BONUS[game.turn] ? ` (+${BONUS[game.turn]} bonus)` : ''}. Place a card face down beside it, or pass.
        {sel && <> Your selected card: <strong>{matchText(sel, currentRiver).toLowerCase()}</strong>.</>}
      </p>
    )
    controls = (
      <div className="controls">
        <button className="btn btn--primary" disabled={!selected} onClick={() => onPlace(selected)}>
          Place card
        </button>
        <button className="btn" onClick={() => onPlace(null)}>
          Pass
        </button>
      </div>
    )
  } else if (game.phase === 'count') {
    const res = game.results[s]
    if (!game.awaitingNext) {
      const pCard = game.placed.player[s]
      const m = matches(pCard, game.river[s])
      status = <p>Counting river card {s + 1}. The bot has chosen its claim. Choose yours.</p>
      controls = (
        <div className="controls controls--claims">
          {TYPES.map((t) => {
            const used = game.used.player.includes(t)
            const ok = m.includes(t)
            return (
              <button
                key={t}
                className={`btn btn--claim ${ok ? 'btn--primary' : ''}`}
                disabled={used}
                onClick={() => update((g) => resolve(g, t))}
              >
                <span>{TYPE_LABEL[t]}</span>
                <small>{used ? 'used' : ok ? `${points(t, s)} pts` : 'misclaim'}</small>
              </button>
            )
          })}
        </div>
      )
    } else {
      status = <p>{resultText(res)}</p>
      controls = (
        <div className="controls">
          <button className="btn btn--primary" onClick={() => update((g) => enterSlot(g, g.countSlot + 1))}>
            {s >= lastSlotWithCard ? 'See final score' : 'Next river card'}
          </button>
        </div>
      )
    }
  } else {
    const d = game.scores.player - game.scores.bot
    const held = game.hands.player.length
    const matchLine =
      winner === 'player'
        ? `You win the match, ${match.player} to ${match.bot}!`
        : winner === 'bot'
          ? `The bot wins the match, ${match.bot} to ${match.player}.`
          : winner === 'tie'
            ? `The match ends in a tie, ${match.player} each.`
            : `Match: you ${match.player}, bot ${match.bot}. First to ${TARGET} wins.`
    status = (
      <>
        <p className="final">
          {d > 0 ? `You win this game by ${d}.` : d < 0 ? `The bot wins this game by ${-d}.` : 'This game is a tie.'}
        </p>
        <p>
          Game score: you {game.scores.player}, bot {game.scores.bot}.
          {held > 0 && ` You held ${held} card${held > 1 ? 's' : ''}.`}
        </p>
        <p className={winner ? 'final final--match' : ''}>{matchLine}</p>
      </>
    )
    controls = (
      <div className="controls">
        <button className="btn btn--primary" onClick={nextGame}>
          {winner ? 'New match' : 'Next game'}
        </button>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="top">
        <h1 className="title">The River</h1>
        <button className="btn btn--soft" onClick={() => setRulesOpen(true)}>
          How to play
        </button>
      </header>

      <section className="scoreboard" aria-label="Score">
        <p className="scoreboard__label">
          {game.phase === 'over' ? `Game ${match.games}` : `Game ${match.games + 1}`} · first to {TARGET}
        </p>
        <MatchSide who="You" total={match.player} current={game.scores.player} side="player" live={game.phase !== 'over'} />
        <MatchSide who="Bot" total={match.bot} current={game.scores.bot} side="bot" live={game.phase !== 'over'} />
      </section>

      <RulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />

      <section className="bank bank--bot" aria-label="Bot's hand">
        <div className="bank__hand">
          <span className="bank__label">Bot</span>
          {game.hands.bot.map((c) => (
            <Card key={c.id} faceDown size="sm" />
          ))}
          {game.hands.bot.length === 0 && <span className="bank__empty">no cards left</span>}
        </div>
        {game.phase !== 'place' && <ClaimPills used={game.used.bot} who="Bot" />}
      </section>

      <div className="river-scroll">
        <div className="river-grid" role="group" aria-label="The river">
          <div className="water" aria-hidden="true" />
          {Array.from({ length: RIVER_LEN }, (_, i) => {
            const bCard = game.placed.bot[i]
            const pCard = game.placed.player[i]
            const river = game.river[i]
            const res = game.results[i]
            const current = i === s && game.phase !== 'over'
            return (
              <div key={i} className={`col ${current ? 'is-current' : ''}`} style={{ gridColumn: i + 1 }}>
                <div className="slot slot--bot">
                  {bCard ? (
                    <Card card={bCard} faceDown={!game.revealed[i]} highlight={res && res.outcome === 'bot' ? 'bot' : null} />
                  ) : (
                    <span className="slot__empty" />
                  )}
                </div>
                <div className="slot slot--river">
                  {river ? (
                    <Card card={river} fresh={game.phase === 'place' && i === game.turn} />
                  ) : (
                    <span className="slot__empty slot__empty--water">{BONUS[i] ? `+${BONUS[i]}` : ''}</span>
                  )}
                </div>
                <div className="slot slot--player">
                  {pCard ? (
                    <Card
                      card={pCard}
                      dim={!game.revealed[i]}
                      highlight={res && res.outcome === 'player' ? 'player' : null}
                    />
                  ) : (
                    <span className="slot__empty" />
                  )}
                </div>
                <div className="col__result">
                  {res && (res.player || res.bot ? (
                    <span className={`chip chip--${res.player ? 'player' : 'bot'}`}>+{res.player || res.bot}</span>
                  ) : res.outcome === 'wash' ? (
                    <span className="chip">wash</span>
                  ) : (
                    <span className="chip">0</span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <section className="status" aria-live="polite">
        {status}
        {controls}
      </section>

      <section className="bank bank--player" aria-label="Your hand">
        {game.phase !== 'place' && <ClaimPills used={game.used.player} who="You" />}
        <div className="bank__hand bank__hand--player">
          {game.hands.player.map((c) => (
            <div key={c.id} className="hand-card">
              <Card
                card={c}
                size="lg"
                selected={selected === c.id}
                onClick={game.phase === 'place' ? () => setSelected(selected === c.id ? null : c.id) : undefined}
              />
              {game.phase === 'place' && <span className="hand-card__match">{matchText(c, currentRiver)}</span>}
            </div>
          ))}
          {game.hands.player.length === 0 && <span className="bank__empty">All your cards are in the river</span>}
        </div>
      </section>
    </div>
  )
}
