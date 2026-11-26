import React from 'react'
import { useApp } from '../lib/store.jsx'
import { Btn, Card, EmptyState, IconBtn, Sheet } from '../components/ui.jsx'

export default function MistakeDeck({ onClose, openOverlay }) {
  const { state, clearMistakes, removeMistake } = useApp()
  const mistakes = Array.isArray(state.mistakes) ? state.mistakes : []

  const quizDeck = mistakes.map((item) => {
    const options = Array.isArray(item.options) ? item.options : []
    return {
      prompt: item.prompt || '',
      options,
      answerIndex: Number(item.answerIndex) || 0,
      citation: item.citation || '',
      explanation: item.explanation || '',
    }
  })

  return (
    <Sheet
      open
      onClose={onClose}
      title="Mistake Review Deck"
      eyebrow={`${mistakes.length} SAVED`}
      footer={
        <div className="flex gap-2">
          <Btn
            className="flex-1"
            icon="playCircle"
            disabled={!quizDeck.length}
            onClick={() => {
              if (typeof openOverlay === 'function') {
                openOverlay({
                  type: 'quiz',
                  title: 'Mistake Review',
                  questions: quizDeck,
                  context: 'Mistake Review',
                })
              }
            }}
          >
            Quiz me
          </Btn>
          <Btn variant="outline" className="flex-1" icon="refresh" disabled={!mistakes.length} onClick={clearMistakes}>
            Clear deck
          </Btn>
        </div>
      }
    >
      {!mistakes.length ? (
        <EmptyState
          icon="check"
          title="Your deck is clear"
          text="Missed questions will be saved here so you can review them and try again."
        />
      ) : (
        <div className="space-y-3">
          {mistakes.map((item, index) => {
            const options = Array.isArray(item.options) ? item.options : []
            const answerIndex = Number(item.answerIndex)
            const correctAnswer = Number.isInteger(answerIndex) ? options[answerIndex] : null
            return (
              <Card key={item.id || `${item.prompt}-${index}`} className="relative p-4 pr-12">
                <IconBtn
                  name="x"
                  label="Remove from deck"
                  size={14}
                  className="absolute right-2 top-2 h-8 w-8"
                  onClick={() => removeMistake(item.id)}
                />
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  {item.context || 'Review'}
                </p>
                <p className="mt-2 text-sm font-bold leading-snug">{item.prompt || 'Question unavailable'}</p>
                <p className="mt-2 font-serif text-xs leading-relaxed text-muted">
                  {item.citation || 'Citation unavailable'}
                </p>
                <div className="mt-3 border-t border-line pt-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Correct answer</p>
                  <p className="mt-1 text-sm font-semibold">{correctAnswer || 'Answer unavailable'}</p>
                </div>
                {item.explanation ? (
                  <p className="mt-3 border-t border-line pt-3 font-serif text-xs leading-relaxed">
                    {item.explanation}
                  </p>
                ) : null}
              </Card>
            )
          })}
        </div>
      )}
    </Sheet>
  )
}
