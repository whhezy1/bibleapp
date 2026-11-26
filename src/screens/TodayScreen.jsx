import React, { useEffect, useMemo, useState } from 'react'
import { books, cleanText, dailyVerse, getStory, getVerse, plans, topics } from '../lib/data.js'
import { currentSeason } from '../lib/study.js'
import { narrate, narrationSupported, stopNarration } from '../lib/speech.js'
import { DAILY_GOAL, useApp } from '../lib/store.jsx'
import { ActivityCalendar, GoalRing } from '../components/insights.jsx'
import { Btn, Card, Chip, Icon, ProgressBar, Screen, SectionHeader } from '../components/ui.jsx'

const bookAliases = { psalm: 'Psalms', 'song of songs': 'Song of Solomon' }

function parseReference(reference) {
  const value = cleanText(reference)
  const match = value.match(/^(.+?)\s+(\d+)(?::\d+(?:[-–]\d+)?)?$/)
  if (!match) return null
  const raw = match[1].trim()
  const number = Number(match[2])
  if (!raw || !Number.isFinite(number) || number < 1) return null
  let book = bookAliases[raw.toLowerCase()] || raw
  const known = books.find((item) => item && item.name && item.name.toLowerCase() === book.toLowerCase())
  if (known) book = known.name
  return { book, number }
}

function resolveVerse(reference) {
  if (!reference) return null
  const normalized = cleanText(reference).replace(/^Psalm\b/i, 'Psalms')
  return getVerse(reference) || getVerse(normalized)
}

export default function TodayScreen({ openOverlay, setTab }) {
  const { state } = useApp()
  const [activeTopic, setActiveTopic] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const [supported] = useState(() => narrationSupported())

  useEffect(() => () => stopNarration(), [])

  const verse = dailyVerse()
  const topicList = Array.isArray(topics) ? topics : []
  const planList = Array.isArray(plans) ? plans.slice(0, 3) : []
  const selectedTopic = topicList.find((topic) => topic && topic.label === activeTopic) || null

  const matchedVerses = useMemo(() => {
    const refs = selectedTopic && Array.isArray(selectedTopic.verseRefs) ? selectedTopic.verseRefs : []
    return refs
      .map((reference) => ({ reference, text: resolveVerse(reference)?.text || '' }))
      .filter((item) => item.text)
  }, [selectedTopic])

  const matchedStories = useMemo(() => {
    const ids = selectedTopic && Array.isArray(selectedTopic.storyIds) ? selectedTopic.storyIds : []
    return ids.map((id) => getStory(id)).filter(Boolean)
  }, [selectedTopic])

  const chapterFor = (reference) => {
    const parsed = parseReference(reference)
    if (!parsed) return
    openOverlay({ type: 'chapter', ...parsed })
  }

  const shareFor = (reference, text) => openOverlay({ type: 'share', reference, text })

  const history = Array.isArray(state.history) ? state.history : []
  const hearts = Math.min(3, Math.max(0, Number(state.hearts) || 0))
  const dailyReads = Math.min(DAILY_GOAL, Math.max(0, Number(state.dailyReads) || 0))
  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <Screen title="Today" eyebrow={todayLabel}>
      <Card className="relative overflow-hidden">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted">Verse of the Day</p>
          <div className="flex items-center gap-1">
            <Icon name="sparkles" size={16} className="text-muted" />
            <button
              type="button"
              disabled={!supported}
              aria-label={speaking ? 'Stop verse narration' : 'Read verse aloud'}
              onClick={() => {
                if (speaking) {
                  stopNarration()
                  setSpeaking(false)
                } else {
                  setSpeaking(Boolean(narrate(`${verse?.reference || ''}. ${verse?.text || ''}`, () => setSpeaking(false))))
                }
              }}
              className="pressable flex h-8 w-8 items-center justify-center rounded-full border border-line text-muted disabled:opacity-40"
            >
              <Icon name={speaking ? 'pause' : 'volume'} size={14} />
            </button>
          </div>
        </div>
        <p className="mt-4 font-serif text-[22px] leading-[1.6] text-ink">{verse?.text || ''}</p>
        <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{verse?.reference || ''}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Btn size="sm" icon="share" onClick={() => shareFor(verse?.reference || '', verse?.text || '')}>Share</Btn>
          <Btn size="sm" variant="outline" icon="bible" onClick={() => chapterFor(verse?.reference)}>Open in Bible</Btn>
        </div>
      </Card>

      <section className="mt-7">
        <SectionHeader title="How Are You Feeling?" subtitle="Name it, and find a witness for today." icon="heart" />
        <div className="flex flex-wrap gap-2">
          {topicList.map((topic) => (
            <Chip
              key={topic.label}
              active={activeTopic === topic.label}
              onClick={() => setActiveTopic((current) => (current === topic.label ? '' : topic.label))}
            >
              {topic.label}
            </Chip>
          ))}
        </div>

        {selectedTopic ? (
          <div className="mt-4 space-y-3">
            {matchedVerses.map((item) => (
              <Card key={item.reference} className="py-3">
                <button
                  type="button"
                  className="w-full text-left"
                  onClick={() => shareFor(item.reference, item.text)}
                >
                  <p className="font-serif text-[15px] leading-relaxed text-ink">{item.text}</p>
                </button>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => shareFor(item.reference, item.text)}
                    className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted underline underline-offset-4"
                  >
                    {item.reference}
                  </button>
                  <button
                    type="button"
                    onClick={() => chapterFor(item.reference)}
                    className="shrink-0 text-[11px] font-semibold text-ink underline underline-offset-4"
                  >
                    Read chapter
                  </button>
                </div>
              </Card>
            ))}

            {matchedStories.map((story) => (
              <button
                key={story.id}
                type="button"
                onClick={() => openOverlay({ type: 'story', storyId: story.id })}
                className="pressable flex w-full items-center gap-3 rounded-2xl border border-line bg-bg px-4 py-3 text-left"
              >
                <Icon name="stories" size={18} className="shrink-0 text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold text-ink">{story.title}</p>
                  <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.1em] text-muted">
                    {[story.era, story.reference].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Icon name="chevronRight" size={16} className="shrink-0 text-muted" />
              </button>
            ))}

            {!matchedVerses.length && !matchedStories.length ? (
              <Card>
                <p className="text-xs leading-relaxed text-muted">No entries were found for this topic. Try another feeling.</p>
              </Card>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-muted">Choose a feeling to see verses and stories collected for it.</p>
        )}
      </section>

      <section className="mt-7">
        <SectionHeader title="Guided Reading" subtitle={`${currentSeason()} · three paths through the witness`} icon="calendar" />
        <div className="space-y-2.5">
          {planList.map((plan) => {
            const days = Array.isArray(plan.days) ? plan.days : []
            const progress = Array.isArray(state.planProgress?.[plan.id]) ? state.planProgress[plan.id] : []
            const done = Math.min(days.length, progress.length)
            return (
              <Card key={plan.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink">{plan.title}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted">{plan.subtitle || ''}</p>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold tabular-nums text-muted">{done}/{days.length}</span>
                </div>
                <ProgressBar className="mt-3" value={days.length ? (done / days.length) * 100 : 0} />
                <Btn size="sm" variant="outline" className="mt-3" icon="arrowRight" onClick={() => openOverlay({ type: 'plan', planId: plan.id })}>
                  Open plan
                </Btn>
              </Card>
            )
          })}
          {!planList.length ? (
            <Card><p className="text-xs text-muted">Reading plans are not available yet.</p></Card>
          ) : null}
        </div>
      </section>

      <section className="mt-7">
        <SectionHeader title="Daily Rhythm" subtitle="Small steps, kept faithfully." icon="flame" />
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
                <Icon name="flame" size={20} className="text-accent" />
              </div>
              <div>
                <p className="text-lg font-bold tabular-nums leading-none text-ink">{Number(state.streak) || 0} days</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted">Daily streak</p>
              </div>
            </div>
            <GoalRing value={dailyReads} />
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Hearts</p>
              <p className="mt-1 text-lg leading-none tracking-[0.2em]" aria-label={`${hearts} of 3 hearts`}>
                {[0, 1, 2].map((index) => (
                  <span key={index} className={index < hearts ? 'text-accent' : 'text-muted'}>♥</span>
                ))}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Manna</p>
              <p className="mt-1 text-lg font-bold tabular-nums leading-none text-ink">{Number(state.xp) || 0} XP</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
              <span>Today’s reading</span>
              <span className="tabular-nums">{dailyReads}/{DAILY_GOAL}</span>
            </div>
            <ProgressBar className="mt-2" value={(dailyReads / DAILY_GOAL) * 100} />
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Last four weeks</p>
            <div className="mt-3">
              <ActivityCalendar activity={state.activity || {}} />
            </div>
          </div>
        </Card>
      </section>

      <section className="mt-7">
        <SectionHeader title="Continue" subtitle="Pick up where you left off." icon="play" />
        {history.length ? (
          <div className="space-y-2">
            {history.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openOverlay(
                  item.type === 'chapter'
                    ? { type: 'chapter', book: item.book, number: item.number }
                    : item.type === 'story'
                      ? { type: 'story', storyId: item.storyId }
                      : { type: 'plan', planId: item.planId },
                )}
                className="pressable flex w-full items-center gap-3 rounded-xl border border-line bg-bg px-3 py-2.5 text-left"
              >
                <Icon name={item.type === 'chapter' ? 'bible' : item.type === 'story' ? 'stories' : 'calendar'} size={16} className="shrink-0 text-accent" />
                <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink">{item.title}</span>
                <Icon name="chevronRight" size={14} className="shrink-0 text-muted" />
              </button>
            ))}
          </div>
        ) : null}
        <div className={`flex gap-2.5 ${history.length ? 'mt-3' : ''}`}>
          <Btn className="flex-1" icon="stories" onClick={() => setTab?.('stories')}>Stories</Btn>
          <Btn className="flex-1" variant="outline" icon="sparkles" onClick={() => openOverlay({ type: 'memory' })}>Memory</Btn>
          <Btn className="flex-1" variant="outline" icon="play" onClick={() => setTab?.('play')}>Play</Btn>
        </div>
      </section>
    </Screen>
  )
}
