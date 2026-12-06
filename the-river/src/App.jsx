import React, { useState } from 'react'
import Card from './Card.jsx'
import { newGame, matches, scoreSlot, points, TYPES, RIVER_LEN, BONUS, VAL, WIN } from './game.js'
import { botPlace, botClaim } from './bot.js'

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

function Rules() {
  return (
    <details className="rules">
      <summary>How to play</summary>
      <div className="rules__body">
        <p>Over 7 turns a river card is flipped. Each turn you may place one of your 3 cards face down beside it, or pass. The bot does the same at the same time.</p>
        <p>Then the river is counted in order. For each of your cards, claim the number, symbol or color it shares with the river card. You can claim each type only once, and a misclaim still uses up that type.</p>
        <p>Valid claims score color {VAL.color}, symbol {VAL.symbol}, number {VAL.number}. The 6th and 7th river cards add +{BONUS[5]} and +{BONUS[6]}.</p>
        <p>If you both played on the same river card, the rarer type wins and scores +{WIN} more: number beats symbol, symbol beats color. The same type washes both cards away. An invalid card always loses the contest.</p>
      </div>
    </details>
  )
}

export default function App() {
  const [game, setGame] = useState(newGame)
  const [selected, setSelected] = useState(null)

  const update = (fn) => setGame((g) => fn(clone(g)))
  const s = game.phase === 'place' ? game.turn : game.countSlot
  const currentRiver = game.river[game.turn]

  const onPlace = (id) => {
    update((g) => place(g, id))
    setSelected(null)
  }
  const restart = () => {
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
    status = (
      <p className="final">
        {d > 0 ? `You win by ${d}.` : d < 0 ? `The bot wins by ${-d}.` : 'A tie.'} Final score: you {game.scores.player}, bot {game.scores.bot}.
        {game.hands.player.length > 0 && ` You held ${game.hands.player.length} card${game.hands.player.length > 1 ? 's' : ''}.`}
      </p>
    )
    controls = (
      <div className="controls">
        <button className="btn btn--primary" onClick={restart}>
          Play again
        </button>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="top">
        <h1 className="title">The River</h1>
        <div className="score" aria-live="polite">
          <div className="score__side">
            <span>You</span>
            <strong>{game.scores.player}</strong>
          </div>
          <div className="score__side score__side--bot">
            <span>Bot</span>
            <strong>{game.scores.bot}</strong>
          </div>
        </div>
      </header>

      <Rules />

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
