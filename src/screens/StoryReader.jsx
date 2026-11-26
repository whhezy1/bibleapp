import React, { useEffect, useState } from 'react'
import { Btn, Card, EmptyState, Icon, IconBtn } from '../components/ui.jsx'
import { getHero, getStory } from '../lib/data.js'
import { useApp } from '../lib/store.jsx'
import { narrate, narrationSupported, stopNarration } from '../lib/speech.js'
import { readStore } from '../lib/storage.js'

const FONT_KEY = 'selah_font_size'

function readFontSize() {
  try {
    const value = Number(readStore(FONT_KEY))
    return [15, 17, 19, 21].includes(value) ? value : 17
  } catch {
    return 17
  }
}

export default function StoryReader({ storyId, onClose, openOverlay }) {
  const { state, completeStory } = useApp()
  const story = getStory(storyId)
  const [playing, setPlaying] = useState(false)
  const [supported] = useState(() => narrationSupported())
  const [fontSize] = useState(readFontSize)
  const [confirmation, setConfirmation] = useState('')

  useEffect(() => () => stopNarration(), [])

  const hero = story?.heroId ? getHero(story.heroId) : null
  const isComplete = Boolean(story && Array.isArray(state?.completedStories) && state.completedStories.includes(story.id))
  const paragraphs = Array.isArray(story?.paragraphs) ? story.paragraphs : []
  const questions = Array.isArray(story?.quiz) ? story.quiz : []

  const toggleAudio = () => {
    if (playing) {
      stopNarration()
      setPlaying(false)
      return
    }
    const text = paragraphs.filter(Boolean).join(' ')
    const started = narrate(text, () => setPlaying(false))
    setPlaying(Boolean(started))
  }

  const handleComplete = () => {
    const unlocked = completeStory(story)
    if (unlocked) {
      const unlockedHero = getHero(unlocked)
      setConfirmation(`${unlockedHero?.name || 'A hero'} unlocked · +25 XP`)
    } else if (isComplete) {
      setConfirmation('Already marked complete')
    } else {
      setConfirmation('Story complete · +25 XP')
    }
  }

  const topBar = (
    <div className="sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b border-line bg-bg px-3 py-2">
      <IconBtn name="x" label="Close story" onClick={onClose} size={17} className="h-9 w-9 shrink-0" />
      <h1 className="min-w-0 flex-1 truncate text-center text-[13px] font-bold tracking-tight text-ink">
        {story?.title || 'Story'}
      </h1>
      {story ? (
        <IconBtn
          name={playing ? 'pause' : 'volume'}
          label={playing ? 'Stop narration' : 'Read aloud'}
          onClick={toggleAudio}
          disabled={!supported}
          size={17}
          className="h-9 w-9 shrink-0"
        />
      ) : <span className="h-9 w-9 shrink-0" />}
    </div>
  )

  if (!story) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col bg-bg">
        {topBar}
        <div className="flex flex-1 items-center justify-center px-5">
          <div className="w-full max-w-[390px]">
            <EmptyState
              icon="stories"
              title="Story not found"
              text="This story may have moved or is no longer available."
              action="Close"
              onAction={onClose}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-bg">
      {topBar}
      {!supported ? (
        <p className="shrink-0 border-b border-line px-4 py-1.5 text-center text-[10px] text-muted">
          Audio narration is not supported in this browser.
        </p>
      ) : null}

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          <span>{story.era || 'Story'}</span>
          <span>{story.reference || 'Scripture'}</span>
          <span className="inline-flex items-center gap-1 normal-case tracking-normal">
            <Icon name="clock" size={12} /> {Number(story.readMinutes) || 5} min read
          </span>
        </div>
        {playing ? (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-line bg-soft px-3 py-1 text-[10px] font-semibold text-muted">
            <Icon name="volume" size={12} /> Playing narration
          </p>
        ) : null}

        <div className="mt-5 space-y-4">
          {paragraphs.map((paragraph, index) => (
            <p
              key={index}
              className={`font-serif leading-[1.85] text-ink ${index === 0 ? 'first-letter:float-left first-letter:mr-1 first-letter:text-4xl first-letter:font-bold first-letter:leading-none' : ''}`}
              style={{ fontSize: `${fontSize}px` }}
            >
              {paragraph}
            </p>
          ))}
        </div>

        {story.keyVerse ? (
          <div className="mt-7">
            <Card className="bg-soft">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Key verse</p>
              <p className="mt-2 font-serif italic leading-[1.8] text-ink" style={{ fontSize: `${fontSize}px` }}>
                “{story.keyVerse}”
              </p>
              <p className="mt-3 text-[11px] font-semibold text-muted">— {story.keyVerseRef || 'Scripture'}</p>
            </Card>
          </div>
        ) : null}

        {story.takeaway ? (
          <div className="mt-3">
            <Card>
              <div className="flex items-center gap-2 text-muted">
                <Icon name="sparkles" size={14} />
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em]">Takeaway</span>
              </div>
              <p className="mt-2 font-serif leading-[1.75] text-ink" style={{ fontSize: `${fontSize}px` }}>
                {story.takeaway}
              </p>
            </Card>
          </div>
        ) : null}

        {story.heroId ? (
          <button
            type="button"
            onClick={() => openOverlay({ type: 'hero', heroId: story.heroId })}
            className="pressable mt-3 block w-full text-left"
          >
            <Card className="flex items-center gap-3">
              <Icon name="hero" size={19} className="shrink-0 text-muted" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">Meet the hero</p>
                <p className="mt-0.5 text-[13px] font-bold text-ink">{hero?.name || 'Explore this hero'}</p>
              </div>
              <Icon name="chevronRight" size={16} className="shrink-0 text-muted" />
            </Card>
          </button>
        ) : null}
      </div>

      <div className="shrink-0 border-t border-line bg-bg px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
        {confirmation ? (
          <p className="mb-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-ink">
            <Icon name="check" size={13} /> {confirmation}
          </p>
        ) : null}
        <div className="flex gap-2">
          <Btn
            onClick={() => openOverlay({
              type: 'quiz',
              title: story.title,
              questions,
              context: 'Story Quiz',
              storyId: story.id,
            })}
            className="flex-[2]"
            size="sm"
            icon="sparkles"
          >
            Take {questions.length || 5}-question quiz
          </Btn>
          <Btn onClick={handleComplete} variant="outline" size="sm" className="flex-1" icon={isComplete ? 'check' : undefined}>
            {isComplete ? 'Completed' : 'Mark complete'}
          </Btn>
        </div>
      </div>
    </div>
  )
}
