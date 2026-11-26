import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useApp } from '../lib/store.jsx'
import { Btn, EmptyState, Icon, IconBtn, ProgressBar, Stars } from '../components/ui.jsx'

export default function QuizRunner({ config, onClose, openOverlay }) {
  const { state, recordMistake, loseHeart, addXp, saveLevelResult, refillHearts } = useApp()
  const questions = Array.isArray(config?.questions)
    ? config.questions.filter((question) => question && question.prompt)
    : []
  const context = config?.context || 'Review'
  const level = Number(config?.level) > 0 ? Number(config.level) : null
  const total = questions.length
  const hearts = Math.max(0, Number(state.hearts) || 0)

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [selected, setSelected] = useState(null)
  const [phase, setPhase] = useState('question')
  const [eliminated, setEliminated] = useState([])
  const [fiftyUsed, setFiftyUsed] = useState(false)
  const [hintUsed, setHintUsed] = useState(false)
  const [hintRevealed, setHintRevealed] = useState(false)
  const [xpEarned, setXpEarned] = useState(0)
  const [out, setOut] = useState(() => hearts <= 0)
  const savedRef = useRef(false)

  const question = questions[index] || null
  const options = Array.isArray(question?.options) ? question.options : []
  const score = answers.filter(Boolean).length
  const percent = total ? Math.round((score / total) * 100) : 0
  const stars = percent >= 90 ? 3 : percent >= 70 ? 2 : percent >= 50 ? 1 : 0

  const reset = useCallback((startOut = false) => {
    setIndex(0)
    setAnswers([])
    setSelected(null)
    setPhase('question')
    setEliminated([])
    setFiftyUsed(false)
    setHintUsed(false)
    setHintRevealed(false)
    setXpEarned(0)
    setOut(Boolean(startOut))
    savedRef.current = false
  }, [])

  useEffect(() => {
    if (phase !== 'result' || !level || !total || savedRef.current) return
    savedRef.current = true
    saveLevelResult(level, score, total, stars)
  }, [phase, level, score, total, stars, saveLevelResult])

  const choose = (optionIndex) => {
    if (phase !== 'question' || !question || selected !== null) return
    const correct = optionIndex === Number(question.answerIndex)
    setSelected(optionIndex)
    setAnswers((previous) => [...previous, correct])
    setPhase('answered')
    if (correct) {
      addXp(2)
      setXpEarned((previous) => previous + 2)
    } else {
      recordMistake(question, context)
      loseHeart()
      if (hearts <= 1) setOut(true)
    }
  }

  const next = () => {
    if (index + 1 < total) {
      setIndex(index + 1)
      setSelected(null)
      setPhase('question')
      setEliminated([])
      setHintRevealed(false)
    } else {
      setPhase('result')
    }
  }

  const useFifty = () => {
    if (fiftyUsed || phase !== 'question' || !question) return
    const answerIndex = Number(question.answerIndex)
    const wrong = options.map((_, optionIndex) => optionIndex).filter((optionIndex) => optionIndex !== answerIndex)
    setEliminated(wrong.slice(0, 2))
    setFiftyUsed(true)
  }

  const useHint = () => {
    if (hintUsed || phase !== 'question' || !question?.citation) return
    setHintRevealed(true)
    setHintUsed(true)
  }

  const header = (
    <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-3">
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
          {config?.boss ? 'Boss level' : context}
        </p>
        <h2 className="mt-0.5 truncate text-sm font-bold">{config?.title || 'Quiz'}</h2>
      </div>
      <IconBtn name="x" label="Close quiz" size={16} onClick={onClose} className="h-9 w-9 shrink-0" />
    </div>
  )

  const shell = (content) => (
    <div className="absolute inset-0 z-50 flex justify-center bg-bg text-ink">
      <div className="flex h-full w-full max-w-[430px] flex-col border-x border-line bg-bg">{content}</div>
    </div>
  )

  if (!total) {
    return shell(
      <>
        {header}
        <div className="flex min-h-0 flex-1 items-center justify-center px-5">
          <EmptyState
            icon="info"
            title="No questions here"
            text="This quiz has no questions available right now."
            action="Back to Play"
            onAction={onClose}
          />
        </div>
      </>,
    )
  }

  if (out) {
    return shell(
      <>
        {header}
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-7 text-center">
          <Icon name="heart" size={42} />
          <h2 className="mt-4 text-2xl font-bold tracking-tight">Out of hearts</h2>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Your heart count ran out. Refills are always free — pick up right where the path began.
          </p>
          <div className="mt-6 w-full max-w-xs space-y-2">
            <Btn
              className="w-full"
              icon="heart"
              onClick={() => {
                refillHearts()
                reset(false)
              }}
            >
              Refill hearts &amp; retry
            </Btn>
            <Btn variant="outline" className="w-full" onClick={onClose}>
              Back to Play
            </Btn>
          </div>
        </div>
      </>,
    )
  }

  if (phase === 'result') {
    const mistakeCount = Array.isArray(state.mistakes) ? state.mistakes.length : 0
    return shell(
      <>
        {header}
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-7 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-muted">Result</p>
          <div className="mt-4">
            <Stars count={stars} size={34} />
          </div>
          <h2 className="mt-4 text-2xl font-bold tracking-tight">
            {stars === 3 ? 'Flawless' : stars === 2 ? 'Strong work' : stars === 1 ? 'Passed' : 'Keep going'}
          </h2>
          <p className="mt-2 font-serif text-sm leading-relaxed">
            {score} of {total} correct · {percent}%
          </p>
          <p className="mt-2 text-xs text-muted">
            +{xpEarned} quiz XP{level ? ' · level bonus added' : ''}
          </p>
          <div className="mt-7 w-full max-w-xs space-y-2">
            <Btn className="w-full" onClick={onClose}>
              Back to Play
            </Btn>
            <Btn variant="outline" className="w-full" icon="refresh" onClick={() => reset(hearts <= 0)}>
              Retry
            </Btn>
            {mistakeCount > 0 ? (
              <Btn
                variant="ghost"
                className="w-full"
                icon="note"
                onClick={() => (typeof openOverlay === 'function' ? openOverlay({ type: 'mistakes' }) : onClose())}
              >
                Review Mistakes ({mistakeCount})
              </Btn>
            ) : null}
          </div>
        </div>
      </>,
    )
  }

  const answerIndex = Number(question.answerIndex)
  const showCitation = phase === 'answered' || (hintRevealed && phase === 'question')

  return shell(
    <>
      {header}
      <div className="shrink-0 px-4 pt-4">
        <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
          <span className="tabular-nums">
            Question {index + 1} of {total}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Icon name="heartFilled" size={13} />
            {hearts}
          </span>
        </div>
        <ProgressBar className="mt-2" value={((index + (phase === 'answered' ? 1 : 0)) / total) * 100} />
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-4 py-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{context}</p>
        <h3 className="mt-2 font-serif text-lg leading-relaxed">{question.prompt}</h3>
        {showCitation ? (
          <p className="mt-3 font-serif text-xs leading-relaxed text-muted">{question.citation || 'Citation unavailable'}</p>
        ) : null}

        <div className="mt-5 space-y-2">
          {options.map((option, optionIndex) => {
            const isAnswer = optionIndex === answerIndex
            const isPicked = optionIndex === selected
            const eliminatedOption = eliminated.includes(optionIndex)
            let optionClass = 'border-line bg-bg text-ink'
            if (phase === 'answered') {
              if (isAnswer) optionClass = 'border-accent bg-accent text-accent-ink'
              else if (isPicked) optionClass = 'border-2 border-dashed border-ink text-muted'
              else optionClass = 'border-line bg-soft text-muted'
            } else if (eliminatedOption) {
              optionClass = 'border-line bg-soft text-muted opacity-50'
            }
            return (
              <button
                key={optionIndex}
                type="button"
                disabled={phase === 'answered' || eliminatedOption}
                onClick={() => choose(optionIndex)}
                className={`pressable flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm font-semibold leading-snug ${optionClass}`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-[10px] font-bold tabular-nums">
                  {String.fromCharCode(65 + optionIndex)}
                </span>
                <span className="min-w-0 flex-1">{option}</span>
                {phase === 'answered' && isAnswer ? <Icon name="check" size={16} /> : null}
                {phase === 'answered' && isPicked && !isAnswer ? <Icon name="x" size={16} /> : null}
              </button>
            )
          })}
        </div>

        {phase === 'answered' ? (
          <div className="mt-5 rounded-2xl border border-line bg-soft p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              {selected === answerIndex ? 'Correct' : 'The answer'}
            </p>
            <p className="mt-2 font-serif text-sm leading-relaxed">{question.explanation || 'Review this passage.'}</p>
          </div>
        ) : null}
      </div>

      <div className="shrink-0 space-y-2 border-t border-line px-4 py-3">
        {phase === 'question' ? (
          <div className="flex gap-2">
            <Btn variant="outline" size="sm" className="flex-1" icon="zap" disabled={fiftyUsed} onClick={useFifty}>
              {fiftyUsed ? '50/50 used' : '50/50'}
            </Btn>
            <Btn variant="outline" size="sm" className="flex-1" icon="bible" disabled={hintUsed} onClick={useHint}>
              {hintUsed ? 'Hint used' : 'Scripture Hint'}
            </Btn>
          </div>
        ) : (
          <Btn className="w-full" onClick={next}>
            {index + 1 < total ? 'Next question' : 'See results'}
          </Btn>
        )}
      </div>
    </>,
  )
}
