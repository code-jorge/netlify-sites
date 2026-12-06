import React from 'react'

const ICONS = {
  clubs: (
    <>
      <circle cx="12" cy="7.2" r="4.3" />
      <circle cx="6.8" cy="13.4" r="4.3" />
      <circle cx="17.2" cy="13.4" r="4.3" />
      <path d="M10.8 13h2.4l1.6 8.5H9.2z" />
    </>
  ),
  arrows: (
    <>
      <path d="M4.5 19.5 16.2 7.8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M11 4.5h8.5V13z" />
      <path d="M3 15.5l2 2M5.5 13l2 2M8 20.8l-2-2M10.5 18.3l-2-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  swords: (
    <>
      <path d="M12 1.8l2.3 3.2v9.6H9.7V5z" />
      <rect x="6.2" y="14.6" width="11.6" height="2.4" rx="1.2" />
      <rect x="10.9" y="17" width="2.2" height="3.6" />
      <circle cx="12" cy="21.4" r="1.5" />
    </>
  ),
  shields: <path d="M12 2l8.2 3.1v6.1c0 5.3-3.5 9.4-8.2 11.1-4.7-1.7-8.2-5.8-8.2-11.1V5.1z" />,
}

export const SYMBOL_NAMES = { clubs: 'Clubs', arrows: 'Arrows', swords: 'Swords', shields: 'Shields' }

export function SymbolIcon({ symbol, className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      {ICONS[symbol]}
    </svg>
  )
}

export function cardLabel(card) {
  return `${card.number} of ${SYMBOL_NAMES[card.symbol].toLowerCase()}, ${card.color}`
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
