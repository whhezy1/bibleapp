import React, { useState } from 'react'
import { getHero, stories } from '../lib/data.js'
import { useApp } from '../lib/store.jsx'
import { Btn, EmptyState, Icon, Modal } from '../components/ui.jsx'

const xpUnlocks = { sarah: 250, samuel: 500, stephen: 1000 }

function unlockRequirement(hero) {
  if (!hero) return ''
  if (xpUnlocks[hero.id]) return `Reach ${xpUnlocks[hero.id]} XP`
  const story = (Array.isArray(stories) ? stories : []).find((item) => item && item.heroId === hero.id)
  return story ? `Read “${story.title}”` : 'Read more stories'
}

function Portrait({ name }) {
  const initials = String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')

  return (
    <div className="relative mx-auto h-40 w-40 overflow-hidden rounded-full border border-line bg-surface">
      <svg viewBox="0 0 160 160" className="h-full w-full text-ink" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <circle cx="80" cy="80" r="78" />
        <path d="M24 140c7-27 29-43 56-43s49 16 56 43" />
        <circle cx="80" cy="67" r="25" />
        <path d="M55 67c0-23 11-35 25-35s25 12 25 35M46 133h68" />
        <path d="M20 30h28M112 30h28M80 8v10" />
        <path d="M32 112h20M108 112h20" />
      </svg>
      <span className="absolute bottom-5 left-0 right-0 text-center text-[10px] font-bold uppercase tracking-[0.3em] text-muted">{initials}</span>
    </div>
  )
}

export default function HeroCard({ heroId, onClose }) {
  const { state } = useApp()
  const [flipped, setFlipped] = useState(false)
  const hero = getHero(heroId)
  const unlocked = Boolean(heroId) && Array.isArray(state.unlockedHeroes) && state.unlockedHeroes.includes(heroId)
  const locked = Boolean(hero) && !unlocked

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Hall of Faith"
      title={hero ? (locked ? 'Sealed portrait' : hero.name) : 'Hero unavailable'}
    >
      {!hero ? (
        <EmptyState icon="hero" title="Hero not found" text="This portrait could not be opened." />
      ) : locked ? (
        <div className="flex flex-col items-center py-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-line bg-surface">
            <Icon name="lock" size={26} />
          </div>
          <h3 className="mt-4 text-base font-bold text-ink">{hero.name}</h3>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{hero.era || 'Faith'}</p>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">{unlockRequirement(hero)} to unlock this card.</p>
          <Btn size="sm" variant="outline" className="mt-5" onClick={onClose}>Close</Btn>
        </div>
      ) : (
        <div key={flipped ? 'back' : 'front'} className="animate-flip">
          {!flipped ? (
            <div className="text-center">
              <Portrait name={hero.name} />
              <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.22em] text-muted">{hero.era || 'Faith'}</p>
              <h3 className="mt-1 text-xl font-bold tracking-tight text-ink">{hero.name}</h3>
              <Btn size="sm" variant="outline" className="mt-5" icon="arrowRight" onClick={() => setFlipped(true)}>
                Read the back
              </Btn>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2">
                <Icon name="sparkles" size={15} className="text-muted" />
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">The witness</p>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-ink">{hero.bio || ''}</p>

              <div className="mt-5 border-y border-line py-4">
                <p className="font-serif text-[15px] leading-relaxed text-ink">“{hero.keyVerse || ''}”</p>
                <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{hero.keyVerseRef || ''}</p>
              </div>

              <div className="mt-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Did you know</p>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">{hero.funFact || ''}</p>
              </div>

              <Btn size="sm" variant="ghost" className="mt-5" icon="arrowLeft" onClick={() => setFlipped(false)}>
                Back to portrait
              </Btn>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
