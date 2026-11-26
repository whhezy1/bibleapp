import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { cleanText, dayKey, memoryVerses, scramble, timeline, whoSaidIt, wordleWords } from '../lib/data.js'
import { useApp } from '../lib/store.jsx'
import { Btn, EmptyState, Icon, IconBtn, ProgressBar, Screen } from '../components/ui.jsx'

const gameMeta = {
  whoSaidIt: { title: 'Who Said It?', blurb: 'A voice from Scripture' },
  scramble: { title: 'Scripture Scramble', blurb: 'Rebuild the verse, word by word' },
  timeline: { title: 'Timeline Sorter', blurb: 'Put the events in order' },
  wordle: { title: '5-Letter Bible Wordle', blurb: 'One word for today' },
  recall: { title: 'Verse Recall', blurb: 'Fill the missing word' },
}

const fallbackSpeakers = ['God', 'Jesus', 'Moses', 'David', 'Peter', 'Paul', 'Isaiah', 'John', 'Solomon', 'Elijah']

function hashSeed(value) {
  const text = String(value || '')
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function seededShuffle(list, seed) {
  const result = Array.isArray(list) ? list.slice() : []
  let state = (Number(seed) >>> 0) || 1
  for (let i = result.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const target = state % (i + 1)
    const temp = result[i]
    result[i] = result[target]
    result[target] = temp
  }
  return result
}

function seedFor(label) {
  return hashSeed(`${dayKey()}-${label}`)
}

function gameBody(content) {
  return (
    <div className="min-h-0 flex-1 overflow-hidden">{content}</div>
  )
}

function WhoSaidItGame({ onFinish }) {
  const rounds = useState(() => {
    const pool = whoSaidIt.filter((item) => item && cleanText(item.quote) && cleanText(item.speaker))
    const speakers = Array.from(new Set(pool.map((item) => cleanText(item.speaker))))
    return seededShuffle(pool, seedFor('who-said-it')).slice(0, 10).map((item, roundIndex) => {
      const speaker = cleanText(item.speaker)
      const wrong = seededShuffle(speakers.filter((name) => name !== speaker), hashSeed(item.quote)).slice(0, 3)
      const options = [speaker, ...wrong]
      for (const name of fallbackSpeakers) {
        if (options.length >= 4) break
        if (!options.includes(name)) options.push(name)
      }
      return {
        quote: cleanText(item.quote),
        speaker,
        reference: cleanText(item.reference),
        options: seededShuffle(options.slice(0, 4), hashSeed(`${item.quote}-${roundIndex}`)),
      }
    })
  })[0]

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [picked, setPicked] = useState(null)
  const round = rounds[index] || null
  const answered = picked !== null

  if (!rounds.length || !round) {
    return gameBody(
      <div className="px-5 py-10">
        <EmptyState icon="info" title="No quotes available" text="The Who Said It? deck is empty right now." />
      </div>,
    )
  }

  const choose = (name) => {
    if (answered) return
    setPicked(name)
    setAnswers((previous) => [...previous, name === round.speaker])
  }

  const next = () => {
    if (index + 1 < rounds.length) {
      setIndex(index + 1)
      setPicked(null)
    } else {
      onFinish(answers.filter(Boolean).length * 10)
    }
  }

  return gameBody(
    <Screen title="Who Said It?" eyebrow={`ROUND ${index + 1} OF ${rounds.length}`}>
      <ProgressBar value={((index + (answered ? 1 : 0)) / rounds.length) * 100} />
      <blockquote className="mt-6 rounded-2xl border border-line bg-soft p-5 font-serif text-lg leading-relaxed">
        &ldquo;{round.quote}&rdquo;
      </blockquote>
      <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Who said it?</p>
      <div className="mt-2 space-y-2">
        {round.options.map((name, optionIndex) => {
          const isAnswer = name === round.speaker
          let optionClass = 'border-line bg-bg text-ink'
          if (answered) {
            if (isAnswer) optionClass = 'border-accent bg-accent text-accent-ink'
            else if (name === picked) optionClass = 'border-2 border-dashed border-ink text-muted'
            else optionClass = 'border-line bg-soft text-muted'
          }
          return (
            <button
              key={`${name}-${optionIndex}`}
              type="button"
              disabled={answered}
              onClick={() => choose(name)}
              className={`pressable flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold ${optionClass}`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-[10px]">
                {String.fromCharCode(65 + optionIndex)}
              </span>
              <span className="flex-1">{name}</span>
              {answered && isAnswer ? <Icon name="check" size={16} /> : null}
            </button>
          )
        })}
      </div>
      {answered ? (
        <div className="mt-5 rounded-2xl border border-line bg-soft p-4">
          <p className="font-serif text-sm leading-relaxed">{round.reference || 'Reference unavailable'}</p>
          <p className="mt-1 text-xs text-muted">{round.speaker}</p>
          <Btn className="mt-4 w-full" onClick={next}>
            {index + 1 < rounds.length ? 'Next quote' : 'See results'}
          </Btn>
        </div>
      ) : null}
    </Screen>,
  )
}

function ScrambleGame({ onFinish }) {
  const rounds = useState(() =>
    seededShuffle(scramble.filter((item) => item && cleanText(item.text)), seedFor('scramble'))
      .slice(0, 8)
      .map((item, roundIndex) => {
        const tokens = cleanText(item.text).split(' ').filter(Boolean).map((text, tokenIndex) => ({
          id: `${roundIndex}-${tokenIndex}`,
          text,
        }))
        return {
          reference: cleanText(item.reference),
          text: tokens.map((token) => token.text).join(' '),
          tokens,
          shuffled: seededShuffle(tokens, hashSeed(`${item.reference}-${roundIndex}`)),
        }
      })
      .filter((round) => round.tokens.length > 0),
  )[0]

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [available, setAvailable] = useState(() => (rounds[0] ? rounds[0].shuffled : []))
  const [picked, setPicked] = useState([])
  const [checked, setChecked] = useState(false)
  const [hint, setHint] = useState(false)
  const round = rounds[index] || null

  if (!rounds.length || !round) {
    return gameBody(
      <div className="px-5 py-10">
        <EmptyState icon="info" title="No verses available" text="The Scripture Scramble deck is empty right now." />
      </div>,
    )
  }

  const takeToken = (token) => {
    if (checked) return
    setAvailable((previous) => previous.filter((item) => item.id !== token.id))
    setPicked((previous) => [...previous, token])
  }

  const returnToken = (tokenIndex) => {
    if (checked) return
    const token = picked[tokenIndex]
    if (!token) return
    setPicked((previous) => previous.filter((_, position) => position !== tokenIndex))
    setAvailable((previous) => [...previous, token])
  }

  const resetRound = () => {
    if (checked) return
    setAvailable(round.shuffled)
    setPicked([])
  }

  const check = () => {
    if (checked || picked.length !== round.tokens.length) return
    const correct = picked.map((token) => token.text).join(' ') === round.text
    setAnswers((previous) => [...previous, correct])
    setChecked(true)
  }

  const next = () => {
    if (index + 1 < rounds.length) {
      const upcoming = rounds[index + 1]
      setIndex(index + 1)
      setAvailable(upcoming.shuffled)
      setPicked([])
      setChecked(false)
      setHint(false)
    } else {
      onFinish(answers.filter(Boolean).length * 10)
    }
  }

  return gameBody(
    <Screen title="Scripture Scramble" eyebrow={`VERSE ${index + 1} OF ${rounds.length}`}>
      <ProgressBar value={((index + (checked ? 1 : 0)) / rounds.length) * 100} />
      <div className="mt-5 flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Tap words in order</p>
        <div className="flex gap-2">
          <Btn size="sm" variant="ghost" disabled={checked} onClick={resetRound}>
            Reset
          </Btn>
          <Btn size="sm" variant="ghost" disabled={hint || checked} onClick={() => setHint(true)}>
            {hint ? 'Hint shown' : 'Hint'}
          </Btn>
        </div>
      </div>
      {hint || checked ? (
        <p className="mt-2 font-serif text-xs text-muted">{round.reference || 'Reference unavailable'}</p>
      ) : null}

      <div className="mt-4 min-h-[96px] rounded-2xl border border-dashed border-line bg-soft p-3">
        {picked.length ? (
          <div className="flex flex-wrap gap-1.5">
            {picked.map((token, tokenIndex) => (
              <button
                key={token.id}
                type="button"
                disabled={checked}
                onClick={() => returnToken(tokenIndex)}
                className="pressable rounded-lg border border-accent bg-accent px-2 py-1 text-xs font-semibold text-accent-ink"
              >
                {token.text}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted">Your verse will appear here.</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {available.map((token) => (
          <button
            key={token.id}
            type="button"
            disabled={checked}
            onClick={() => takeToken(token)}
            className="pressable rounded-lg border border-line bg-bg px-2.5 py-1.5 text-xs font-semibold"
          >
            {token.text}
          </button>
        ))}
      </div>

      {checked ? (
        <div className="mt-5 rounded-2xl border border-line bg-soft p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
            {answers[answers.length - 1] ? 'Verse restored' : 'The verse'}
          </p>
          <p className="mt-2 font-serif text-sm leading-relaxed">{round.text}</p>
          <Btn className="mt-4 w-full" onClick={next}>
            {index + 1 < rounds.length ? 'Next verse' : 'See results'}
          </Btn>
        </div>
      ) : (
        <Btn className="mt-6 w-full" disabled={picked.length !== round.tokens.length} onClick={check}>
          Check verse
        </Btn>
      )}
    </Screen>,
  )
}

function TimelineGame({ onFinish }) {
  const rounds = useState(() => {
    const pool = timeline.filter((item) => item && cleanText(item.label) && Number.isFinite(Number(item.order)))
    const shuffled = seededShuffle(pool, seedFor('timeline'))
    const groups = []
    for (let start = 0; start < 18 && start + 5 < shuffled.length; start += 6) {
      const group = shuffled.slice(start, start + 6)
      if (group.length >= 2) groups.push(group)
    }
    return groups
  })[0]

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([])
  const [picked, setPicked] = useState([])
  const [checked, setChecked] = useState(false)
  const group = rounds[index] || null
  const ordered = useMemo(
    () => (group ? group.slice().sort((a, b) => Number(a.order) - Number(b.order)) : []),
    [group],
  )
  const available = useMemo(
    () => (group ? seededShuffle(group, hashSeed(group.map((event) => event.order).join('-'))) : []),
    [group],
  )

  if (!rounds.length || !group) {
    return gameBody(
      <div className="px-5 py-10">
        <EmptyState icon="info" title="No events available" text="The Timeline Sorter deck is empty right now." />
      </div>,
    )
  }

  const points = () => picked.reduce((sum, event, position) => {
    const expected = ordered[position]
    return sum + (expected && Number(event.order) === Number(expected.order) ? 10 : 0)
  }, 0)

  const chooseEvent = (event) => {
    if (checked || picked.some((item) => item.order === event.order && item.label === event.label)) return
    setPicked((previous) => [...previous, event])
  }

  const check = () => {
    if (checked || picked.length !== ordered.length) return
    setAnswers((previous) => [...previous, points()])
    setChecked(true)
  }

  const next = () => {
    if (index + 1 < rounds.length) {
      setIndex(index + 1)
      setPicked([])
      setChecked(false)
    } else {
      onFinish(answers.reduce((sum, value) => sum + value, 0))
    }
  }

  return gameBody(
    <Screen title="Timeline Sorter" eyebrow={`SET ${index + 1} OF ${rounds.length}`}>
      <ProgressBar value={((index + (checked ? 1 : 0)) / rounds.length) * 100} />
      <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
        Tap events from earliest to latest
      </p>
      <div className="mt-3 space-y-1.5">
        {picked.map((event, position) => (
          <button
            key={`picked-${position}`}
            type="button"
            disabled={checked}
            onClick={() => setPicked((previous) => previous.filter((_, at) => at !== position))}
            className="pressable flex w-full items-center gap-3 rounded-xl border border-accent bg-accent px-3 py-2 text-left text-xs font-semibold text-accent-ink"
          >
            <span className="tabular-nums">{position + 1}.</span>
            <span className="min-w-0 flex-1">{event.label}</span>
          </button>
        ))}
      </div>
      {!picked.length ? <p className="mt-3 text-xs text-muted">No events chosen yet.</p> : null}

      <div className="mt-5 space-y-2">
        {available
          .filter((event) => !picked.some((item) => item.order === event.order && item.label === event.label))
          .map((event, eventIndex) => (
            <button
              key={`${event.order}-${eventIndex}`}
              type="button"
              disabled={checked}
              onClick={() => chooseEvent(event)}
              className="pressable flex w-full items-center gap-3 rounded-xl border border-line bg-bg px-3 py-2 text-left text-xs font-semibold"
            >
              <Icon name="plus" size={14} />
              <span className="min-w-0 flex-1">{event.label}</span>
            </button>
          ))}
      </div>

      {checked ? (
        <div className="mt-5 rounded-2xl border border-line bg-soft p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Correct order</p>
          <div className="mt-2 space-y-1.5">
            {ordered.map((event, position) => (
              <p key={`${event.order}-${position}`} className="font-serif text-xs leading-relaxed">
                {position + 1}. {event.label}
                <span className="text-muted"> · {event.reference || 'Reference unavailable'}</span>
              </p>
            ))}
          </div>
          <p className="mt-3 text-xs font-bold tabular-nums">{points()} points</p>
          <Btn className="mt-4 w-full" onClick={next}>
            {index + 1 < rounds.length ? 'Next set' : 'See results'}
          </Btn>
        </div>
      ) : (
        <Btn className="mt-6 w-full" disabled={picked.length !== ordered.length} onClick={check}>
          Check order
        </Btn>
      )}
    </Screen>,
  )
}

function letterStatuses(guess, word) {
  const statuses = Array(5).fill('absent')
  const remaining = {}
  for (let i = 0; i < 5; i += 1) {
    if (guess[i] === word[i]) statuses[i] = 'exact'
    else remaining[word[i]] = (remaining[word[i]] || 0) + 1
  }
  for (let i = 0; i < 5; i += 1) {
    if (statuses[i] === 'absent' && remaining[guess[i]] > 0) {
      statuses[i] = 'present'
      remaining[guess[i]] -= 1
    }
  }
  return statuses
}

function WordleGame({ onFinish, onClose }) {
  const { state, setWordle } = useApp()
  const today = dayKey()
  const list = wordleWords.filter((entry) => entry && /^[a-z]{5}$/i.test(String(entry.word || '')))
  const restoredWord = String(state.wordleWord || '').toUpperCase()
  const storedToday = state.wordleDate === today && /^[A-Z]{5}$/.test(restoredWord)
  const word = storedToday && list.some((entry) => String(entry.word).toUpperCase() === restoredWord)
    ? restoredWord
    : list.length
      ? String(list[hashSeed(today) % list.length].word).toUpperCase()
      : ''
  const clue = list.find((entry) => String(entry.word).toUpperCase() === word)?.clue || ''

  const [guesses, setGuesses] = useState(() =>
    storedToday && Array.isArray(state.wordleGuesses)
      ? state.wordleGuesses.filter((guess) => typeof guess === 'string').map((guess) => guess.toUpperCase()).slice(0, 6)
      : [],
  )
  const [input, setInput] = useState('')
  const solved = Boolean(word) && guesses.includes(word)
  const finished = solved || guesses.length >= 6

  useEffect(() => {
    if (!word || (state.wordleDate === today && state.wordleWord === word)) return
    setWordle({ date: today, word, guesses })
  }, [word, today, state.wordleDate, state.wordleWord, guesses, setWordle])

  if (!word) {
    return gameBody(
      <div className="px-5 py-10">
        <EmptyState icon="info" title="No word today" text="The Wordle list is empty right now." />
      </div>,
    )
  }

  const submit = (event) => {
    event.preventDefault()
    if (finished) return
    const guess = input.toUpperCase().replace(/[^A-Z]/g, '')
    if (guess.length !== 5 || guesses.includes(guess)) return
    const nextGuesses = [...guesses, guess]
    setGuesses(nextGuesses)
    setInput('')
    setWordle({ date: today, word, guesses: nextGuesses })
    if (guess === word || nextGuesses.length >= 6) {
      onFinish(Math.max(0, 60 - nextGuesses.length * 10))
    }
  }

  return gameBody(
    <Screen title="Bible Wordle" eyebrow={`DAILY WORD · ${today}`}>
      <p className="font-serif text-sm leading-relaxed text-muted">{clue || 'Find the five-letter word.'}</p>
      <div className="mt-6 space-y-2">
        {Array.from({ length: 6 }, (_, row) => {
          const guess = guesses[row] || ''
          const statuses = guess ? letterStatuses(guess, word) : Array(5).fill('empty')
          return (
            <div key={row} className="flex justify-center gap-2">
              {statuses.map((status, column) => {
                const tileClass = status === 'exact'
                  ? 'border-accent bg-accent text-accent-ink'
                  : status === 'present'
                    ? 'border-2 border-dashed border-ink text-ink'
                    : status === 'absent'
                      ? 'border-line bg-soft text-muted'
                      : 'border-line bg-bg text-muted'
                return (
                  <span
                    key={column}
                    className={`flex h-12 w-12 items-center justify-center rounded-lg border text-lg font-bold ${tileClass}`}
                  >
                    {guess[column] || ''}
                  </span>
                )
              })}
            </div>
          )
        })}
      </div>

      {finished ? (
        <div className="mt-6 rounded-2xl border border-line bg-soft p-4 text-center">
          <p className="text-sm font-bold">{solved ? 'Solved today' : 'Out of guesses'}</p>
          <p className="mt-1 font-serif text-sm">{word}</p>
          <p className="mt-1 text-xs text-muted">Come back tomorrow for a new word.</p>
          <Btn variant="outline" className="mt-4 w-full" onClick={onClose}>
            {solved ? 'Back to Play' : `Score ${Math.max(0, 60 - guesses.length * 10)} · Back to Play`}
          </Btn>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-2">
          <label className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted" htmlFor="wordle-input">
            Your guess ({guesses.length}/6)
          </label>
          <input
            id="wordle-input"
            value={input}
            onChange={(event) => setInput(event.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5))}
            maxLength={5}
            autoComplete="off"
            placeholder="ABCDE"
            className="h-14 w-full rounded-xl border border-line bg-bg px-4 text-center text-2xl font-bold uppercase tracking-[0.35em] placeholder:text-muted"
          />
          <div className="flex gap-2">
            <Btn type="button" variant="outline" className="flex-1" onClick={() => setInput('')} disabled={!input}>
              Clear
            </Btn>
            <Btn type="submit" className="flex-1" disabled={input.length !== 5 || guesses.includes(input)}>
              Submit
            </Btn>
          </div>
        </form>
      )}
    </Screen>,
  )
}

function RecallGame({ onFinish }) {
  const rounds = useState(() => {
    const pool = [...scramble, ...memoryVerses].filter((item) => item && cleanText(item.text).split(/\s+/).length >= 7)
    const wordPool = pool.flatMap((item) => cleanText(item.text)
      .split(/\s+/)
      .map((token) => token.replace(/[^A-Za-z']/g, ''))
      .filter((word) => word.length >= 4 && word.length <= 10))
    return seededShuffle(pool, seedFor('verse-recall')).slice(0, 8).map((item, roundIndex) => {
      const tokens = cleanText(item.text).split(/\s+/)
      const candidates = tokens
        .map((token, position) => ({ position, word: token.replace(/[^A-Za-z']/g, '') }))
        .filter((entry) => entry.word.length >= 4 && entry.word.length <= 10)
      const pick = candidates[Math.floor(candidates.length / 2)] || candidates[0]
      const answer = pick?.word || 'God'
      const distractors = seededShuffle(
        wordPool.filter((word) => word.toLowerCase() !== answer.toLowerCase() && Math.abs(word.length - answer.length) <= 4),
        hashSeed(`${item.reference}-${roundIndex}`),
      )
      const options = seededShuffle(
        [answer, ...Array.from(new Set(distractors.map((word) => word.toLowerCase()))).slice(0, 3)],
        hashSeed(`${answer}-${roundIndex}`),
      )
      return {
        reference: item.reference,
        answer,
        options,
        tokens: tokens.map((token, position) => (position === pick?.position ? '______' : token)),
      }
    })
  })[0]

  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState(null)
  const [correct, setCorrect] = useState([])
  const round = rounds[index] || null
  const answered = picked !== null

  if (!round) {
    return gameBody(
      <div className="px-5 py-10">
        <EmptyState icon="info" title="No verses available" text="The recall deck is empty right now." />
      </div>,
    )
  }

  const choose = (word) => {
    if (answered) return
    setPicked(word)
    setCorrect((previous) => [...previous, word.toLowerCase() === round.answer.toLowerCase()])
  }

  const next = () => {
    if (index + 1 < rounds.length) {
      setIndex(index + 1)
      setPicked(null)
    } else {
      onFinish(correct.filter(Boolean).length * 12)
    }
  }

  return gameBody(
    <Screen title="Verse Recall" eyebrow={`ROUND ${index + 1} OF ${rounds.length}`}>
      <ProgressBar value={((index + (answered ? 1 : 0)) / rounds.length) * 100} />
      <div className="mt-6 rounded-2xl border border-line bg-soft p-5">
        <p className="font-serif text-[18px] leading-[1.8] text-ink">{round.tokens.join(' ')}</p>
        <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-accent">{round.reference}</p>
      </div>
      <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Choose the missing word</p>
      <div className="mt-2 space-y-2">
        {round.options.map((word, optionIndex) => {
          const isAnswer = word.toLowerCase() === round.answer.toLowerCase()
          let optionClass = 'border-line bg-bg text-ink'
          if (answered) {
            if (isAnswer) optionClass = 'border-accent bg-accent text-accent-ink'
            else if (word === picked) optionClass = 'border-2 border-dashed border-ink text-muted'
            else optionClass = 'border-line bg-soft text-muted'
          }
          return (
            <button
              key={`${word}-${optionIndex}`}
              type="button"
              disabled={answered}
              onClick={() => choose(word)}
              className={`pressable flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-[13px] font-semibold ${optionClass}`}
            >
              <span>{word}</span>
              {answered && isAnswer ? <Icon name="check" size={15} /> : null}
            </button>
          )
        })}
      </div>
      {answered ? (
        <Btn className="mt-5 w-full" onClick={next}>
          {index + 1 < rounds.length ? 'Next verse' : 'Finish'}
        </Btn>
      ) : null}
    </Screen>,
  )
}

export default function GameOverlay({ game, onClose }) {
  const { addXp, setGameScore } = useApp()
  const [finished, setFinished] = useState(null)
  const [runId, setRunId] = useState(0)
  const meta = gameMeta[game]

  const finish = useCallback((score) => {
    const safeScore = Math.max(0, Math.round(Number(score) || 0))
    const xp = Math.max(2, Math.round(safeScore / 5))
    setGameScore(game, safeScore)
    addXp(xp)
    setFinished({ score: safeScore, xp })
  }, [game, addXp, setGameScore])

  const shell = (content) => (
    <div className="absolute inset-0 z-50 flex justify-center bg-bg text-ink">
      <div className="flex h-full w-full max-w-[430px] flex-col border-x border-line bg-bg">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Arcade</p>
            <h2 className="mt-0.5 truncate text-sm font-bold">{meta ? meta.title : 'Game'}</h2>
          </div>
          <IconBtn name="x" label="Close game" size={16} onClick={onClose} className="h-9 w-9 shrink-0" />
        </div>
        {content}
      </div>
    </div>
  )

  if (!meta) {
    return shell(
      <div className="flex min-h-0 flex-1 items-center justify-center px-5">
        <EmptyState icon="info" title="Game not found" text="Choose a game from the Play tab." action="Back to Play" onAction={onClose} />
      </div>,
    )
  }

  if (finished) {
    return shell(
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-7 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-muted">Game complete</p>
        <Icon name="trophy" size={44} className="mt-5" />
        <h3 className="mt-4 text-2xl font-bold tracking-tight">{meta.title}</h3>
        <p className="mt-3 text-sm">
          Score <span className="font-bold tabular-nums">{finished.score}</span>
        </p>
        <p className="mt-1 text-xs text-muted">+{finished.xp} XP earned</p>
        <div className="mt-7 w-full max-w-xs space-y-2">
          <Btn
            className="w-full"
            icon="refresh"
            onClick={() => {
              setFinished(null)
              setRunId((previous) => previous + 1)
            }}
          >
            Play again
          </Btn>
          <Btn variant="outline" className="w-full" onClick={onClose}>
            Back to Play
          </Btn>
        </div>
      </div>,
    )
  }

  if (game === 'whoSaidIt') return shell(<WhoSaidItGame key={runId} onFinish={finish} />)
  if (game === 'scramble') return shell(<ScrambleGame key={runId} onFinish={finish} />)
  if (game === 'timeline') return shell(<TimelineGame key={runId} onFinish={finish} />)
  if (game === 'recall') return shell(<RecallGame key={runId} onFinish={finish} />)
  return shell(<WordleGame key={runId} onFinish={finish} onClose={onClose} />)
}
