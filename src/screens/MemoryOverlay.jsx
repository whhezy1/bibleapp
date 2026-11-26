import React, { useEffect, useMemo, useState } from 'react'
import { dayKey } from '../lib/data.js'
import { memoryDeck, memoryInterval } from '../lib/study.js'
import { useApp } from '../lib/store.jsx'
import { Btn, Icon, IconBtn, ProgressBar, Sheet } from '../components/ui.jsx'

export default function MemoryOverlay({ onClose }) {
  const { state, recordMemory } = useApp()
  const deck = useMemo(() => memoryDeck({
    bookmarks: state.bookmarks,
    labels: state.bookmarkLabels,
    progress: state.memoryProgress,
  }), [state.bookmarks, state.bookmarkLabels, state.memoryProgress])

  const dueDeck = useMemo(() => {
    const today = dayKey()
    const due = deck.filter((item) => !item.due || item.due <= today)
    return (due.length ? due : deck).slice(0, 12)
  }, [deck])

  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [known, setKnown] = useState(0)
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    const handler = (event) => {
      if (event.key === 'Escape') onClose?.()
      if (event.key === ' ' && !finished && dueDeck[index]) {
        event.preventDefault()
        setRevealed(true)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose, finished, dueDeck, index])

  const card = dueDeck[index]
  const answer = (didKnow) => {
    if (!card) return
    if (didKnow) setKnown((count) => count + 1)
    recordMemory(card.reference, didKnow)
    if (index + 1 >= dueDeck.length) setFinished(true)
    else {
      setIndex(index + 1)
      setRevealed(false)
    }
  }

  return (
    <Sheet open onClose={onClose} eyebrow="Verse memory" title="Recall & retain">
      {!deck.length ? (
        <p className="py-8 text-center text-[12px] leading-relaxed text-muted">
          No memory verses yet. Label a bookmark “Memorize” from the chapter reader.
        </p>
      ) : finished ? (
        <div className="py-6 text-center">
          <Icon name="trophy" size={30} className="mx-auto text-accent" />
          <p className="mt-4 text-lg font-bold">Session complete</p>
          <p className="mt-1 text-[12px] text-muted">{known} of {dueDeck.length} recalled confidently</p>
          <div className="mt-5 flex justify-center gap-2">
            <Btn size="sm" variant="outline" onClick={onClose}>Close</Btn>
            <Btn
              size="sm"
              onClick={() => { setIndex(0); setRevealed(false); setKnown(0); setFinished(false) }}
            >
              Again
            </Btn>
          </div>
        </div>
      ) : card ? (
        <>
          <ProgressBar value={(index / dueDeck.length) * 100} />
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
            Card {index + 1} of {dueDeck.length} · Box {card.box + 1}
          </p>
          <div className="animate-flip mt-4 rounded-2xl border border-line bg-soft p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent">{card.reference}</p>
            <p
              className="mt-4 font-serif text-[19px] leading-[1.7] text-ink"
              style={revealed ? undefined : { filter: 'blur(7px)', userSelect: 'none' }}
              aria-hidden={!revealed}
            >
              {card.text}
            </p>
            {!revealed ? <p className="mt-4 text-[11px] text-muted">Recall it, then reveal to check.</p> : null}
          </div>
          <p className="mt-3 text-[10px] leading-relaxed text-muted">
            Confident answers return in {memoryInterval(Math.min(4, card.box + 1)) || 0} days. A miss restarts the card.
          </p>
          <div className="mt-5 flex gap-2">
            {!revealed ? (
              <Btn className="flex-1" icon="sparkles" onClick={() => setRevealed(true)}>Reveal</Btn>
            ) : (
              <>
                <Btn className="flex-1" variant="outline" onClick={() => answer(false)}>Again</Btn>
                <Btn className="flex-1" icon="check" onClick={() => answer(true)}>I knew it</Btn>
              </>
            )}
          </div>
        </>
      ) : null}
      <div className="mt-4 flex justify-end">
        <IconBtn name="x" label="Close memory session" onClick={onClose} className="h-9 w-9" size={15} />
      </div>
    </Sheet>
  )
}
