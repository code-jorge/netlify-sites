import React from 'react'

const ICONS = {
  triangle: <path d="M12 3.5 21 19.5H3z" />,
  circle: <circle cx="12" cy="12" r="8.2" />,
  rhombus: <path d="M12 2.5 20.5 12 12 21.5 3.5 12z" />,
}

export const SYMBOL_NAMES = { triangle: 'Triangle', circle: 'Circle', rhombus: 'Rhombus' }

export function SymbolIcon({ symbol, className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[symbol]}
    </svg>
  )
}

export function cardLabel(card) {
  return `${card.number}, ${card.color} ${SYMBOL_NAMES[card.symbol].toLowerCase()}`
}

export default function Card({ card, faceDown, selected, dim, onClick, size = 'md', fresh, highlight }) {
  const cls = ['card', `card--${size}`]
  if (faceDown) cls.push('card--back')
  else cls.push(`ink-${card.color}`)
  if (selected) cls.push('is-selected')
  if (dim) cls.push('is-dim')
  if (fresh) cls.push('is-fresh')
  if (highlight) cls.push(`hl-${highlight}`)
  const content = faceDown ? null : (
    <>
      <span className="card__num">{card.number}</span>
      <SymbolIcon symbol={card.symbol} className="card__icon" />
      <span className="card__num card__num--flip">{card.number}</span>
    </>
  )
  if (onClick) {
    return (
      <button
        type="button"
        className={cls.join(' ')}
        onClick={onClick}
        aria-pressed={!!selected}
        aria-label={faceDown ? 'Face-down card' : cardLabel(card)}
      >
        {content}
      </button>
    )
  }
  return (
    <div className={cls.join(' ')} role="img" aria-label={faceDown ? 'Face-down card' : cardLabel(card)}>
      {content}
    </div>
  )
}
