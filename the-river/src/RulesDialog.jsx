import React, { useEffect, useRef } from 'react'
import Card, { SymbolIcon, SYMBOL_NAMES } from './Card.jsx'
import { NUMBERS, COLORS, SYMBOLS, VAL, BONUS, WIN, TARGET, RIVER_LEN, HAND } from './game.js'

const c = (number, color, symbol) => ({ number, color, symbol })

function Pair({ river, card, title, children }) {
  return (
    <figure className="example">
      <div className="example__cards">
        <div className="example__card">
          <Card card={river} size="sm" />
          <span>River</span>
        </div>
        <div className="example__card">
          <Card card={card} size="sm" />
          <span>Yours</span>
        </div>
      </div>
      <figcaption>
        <strong>{title}</strong>
        <span>{children}</span>
      </figcaption>
    </figure>
  )
}

function Contest({ river, you, bot, children }) {
  return (
    <figure className="example example--wide">
      <div className="example__cards">
        <div className="example__card">
          <Card card={bot} size="sm" />
          <span>Bot</span>
        </div>
        <div className="example__card">
          <Card card={river} size="sm" />
          <span>River</span>
        </div>
        <div className="example__card">
          <Card card={you} size="sm" />
          <span>You</span>
        </div>
      </div>
      <figcaption>{children}</figcaption>
    </figure>
  )
}

export default function RulesDialog({ open, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="rules-title"
      onClose={onClose}
      // A click on the dialog element itself (not its content) is a click on the backdrop.
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="modal__inner">
        <header className="modal__head">
          <h2 id="rules-title">How to play</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>

        <section>
          <h3>The goal</h3>
          <p>
            You play a match of several short games against the bot. Points from each game are added to the match total
            once that game ends. When a game ends with someone on {TARGET} or more, the higher total wins the match. Equal
            totals are a tie.
          </p>
        </section>

        <section>
          <h3>The cards</h3>
          <p>
            There are 60 cards, and every combination of these appears exactly once:
          </p>
          <div className="legend">
            <div className="legend__row">
              <span className="legend__label">Numbers</span>
              {NUMBERS.map((n) => (
                <span key={n} className="legend__chip legend__chip--num">
                  {n}
                </span>
              ))}
            </div>
            <div className="legend__row">
              <span className="legend__label">Colors</span>
              {COLORS.map((col) => (
                <span key={col} className="legend__chip">
                  <span className={`swatch ink-${col}`} aria-hidden="true" />
                  {col}
                </span>
              ))}
            </div>
            <div className="legend__row">
              <span className="legend__label">Symbols</span>
              {SYMBOLS.map((s) => (
                <span key={s} className="legend__chip">
                  <SymbolIcon symbol={s} className="legend__icon" />
                  {SYMBOL_NAMES[s]}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section>
          <h3>Placing</h3>
          <p>
            You and the bot each get {HAND} cards. Over {RIVER_LEN} turns a new river card is turned face up. Each turn
            you may place one of your cards face down beside it, or pass. The bot decides at the same time, without seeing
            your choice. You will have more turns than cards, so pick your moments.
          </p>
        </section>

        <section>
          <h3>Matching</h3>
          <p>
            A card matches its river card when it shares the number, the color or the symbol. The rarer the match, the more
            it is worth:
          </p>
          <div className="examples">
            <Pair river={c(3, 'blue', 'circle')} card={c(3, 'red', 'triangle')} title={`Number · ${VAL.number} points`}>
              Rarest: about 1 card in 5 shares a number.
            </Pair>
            <Pair river={c(2, 'purple', 'rhombus')} card={c(5, 'purple', 'circle')} title={`Color · ${VAL.color} points`}>
              About 1 card in 4 shares a color.
            </Pair>
            <Pair river={c(4, 'black', 'triangle')} card={c(1, 'red', 'triangle')} title={`Symbol · ${VAL.symbol} points`}>
              Most common: about 1 card in 3 shares a symbol.
            </Pair>
            <Pair river={c(2, 'red', 'circle')} card={c(2, 'blue', 'circle')} title="Two matches">
              Number and symbol both match, but you claim only one of them.
            </Pair>
          </div>
        </section>

        <section>
          <h3>Counting</h3>
          <p>
            After the last river card, the river is counted from left to right. For each of your cards you claim number,
            color or symbol. You can claim each type <strong>only once per game</strong>, so with three cards in the river
            you need three different matches. A claim that doesn’t match is a misclaim: it scores nothing and still uses up
            that type. The bot claims at the same time.
          </p>
          <p>
            The last two river cards are worth more: +{BONUS[5]} on the 6th and +{BONUS[6]} on the 7th.
          </p>
        </section>

        <section>
          <h3>Contests</h3>
          <p>
            When you and the bot both placed a card on the same river card, only one of you can score it. The rarer valid
            claim wins and earns +{WIN} on top: <strong>number beats color, color beats symbol</strong>. A valid claim always
            beats an invalid one. If you both claim the same type, the cards wash away and nobody scores.
          </p>
          <div className="examples">
            <Contest river={c(4, 'blue', 'rhombus')} you={c(4, 'red', 'circle')} bot={c(1, 'blue', 'triangle')}>
              You claim number, the bot claims color. Number is rarer, so you score{' '}
              {VAL.number} + {WIN} = {VAL.number + WIN}. The bot scores nothing.
            </Contest>
            <Contest river={c(5, 'black', 'circle')} you={c(2, 'black', 'triangle')} bot={c(3, 'black', 'rhombus')}>
              You both claim color. The cards wash away and nobody scores.
            </Contest>
          </div>
        </section>

        <section>
          <h3>Scoring at a glance</h3>
          <table className="score-table">
            <thead>
              <tr>
                <th scope="col">Claim</th>
                <th scope="col">Points</th>
                <th scope="col">Beats</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Number</td>
                <td>{VAL.number}</td>
                <td>color, symbol</td>
              </tr>
              <tr>
                <td>Color</td>
                <td>{VAL.color}</td>
                <td>symbol</td>
              </tr>
              <tr>
                <td>Symbol</td>
                <td>{VAL.symbol}</td>
                <td>nothing</td>
              </tr>
            </tbody>
          </table>
          <p className="muted">
            Plus +{BONUS[5]} / +{BONUS[6]} on the 6th / 7th river card, and +{WIN} for winning a contest.
          </p>
        </section>

        <div className="modal__foot">
          <button className="btn btn--primary" onClick={onClose}>
            Got it
          </button>
        </div>
      </div>
    </dialog>
  )
}
