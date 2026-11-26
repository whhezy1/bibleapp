import React, { useState } from 'react'
import { getLevelQuestions, getTrivia, worldNames } from '../lib/data.js'
import { useApp } from '../lib/store.jsx'
import {
  Btn,
  Card,
  Chip,
  Icon,
  ProgressBar,
  Screen,
  SectionHeader,
  Segmented,
  Stat,
  Stars,
} from '../components/ui.jsx'

const tiers = [
  { label: 'Beginner', tier: 'beginner', blurb: 'Foundational people, places, and stories from Genesis to Revelation.' },
  { label: 'Disciple', tier: 'disciple', blurb: 'A closer walk: doctrines, journeys, and the meaning behind the text.' },
  { label: 'Scholar', tier: 'scholar', blurb: 'The deep end: details, chronology, and careful comparisons.' },
]

const games = [
  { id: 'whoSaidIt', title: 'Who Said It?', blurb: 'Identify the voice', icon: 'user' },
  { id: 'scramble', title: 'Scripture Scramble', blurb: 'Rebuild the verse', icon: 'note' },
  { id: 'timeline', title: 'Timeline Sorter', blurb: 'Put history in order', icon: 'clock' },
  { id: 'wordle', title: '5-Letter Bible Wordle', blurb: 'One word a day', icon: 'grid' },
  { id: 'recall', title: 'Verse Recall', blurb: 'Fill the missing word', icon: 'sparkles' },
]

function starValue(value) {
  return Math.min(3, Math.max(0, Number(value) || 0))
}

export default function PlayScreen({ openOverlay }) {
  const { state, setDifficulty } = useApp()
  const [selectedWorld, setSelectedWorld] = useState(0)

  const starsByLevel = state.levelStars && typeof state.levelStars === 'object' && !Array.isArray(state.levelStars)
    ? state.levelStars
    : {}
  const gameScores = state.gameScores && typeof state.gameScores === 'object' && !Array.isArray(state.gameScores)
    ? state.gameScores
    : {}
  const mistakes = Array.isArray(state.mistakes) ? state.mistakes : []
  const worlds = worldNames.slice(0, 15)
  const worldIndex = Math.min(14, Math.max(0, selectedWorld))
  const worldName = worlds[worldIndex] || `World ${worldIndex + 1}`
  const levels = Array.from({ length: 10 }, (_, offset) => worldIndex * 10 + offset + 1)

  const completed = Object.keys(starsByLevel).filter((key) => starValue(starsByLevel[key]) > 0).length
  const totalStars = Object.keys(starsByLevel).reduce((sum, key) => sum + starValue(starsByLevel[key]), 0)
  const xp = Math.max(0, Number(state.xp) || 0)
  const difficulty = Math.min(2, Math.max(0, Number(state.difficulty) || 0))
  const tier = tiers[difficulty] || tiers[0]

  const openLevel = (level) => {
    if (typeof openOverlay !== 'function') return
    openOverlay({
      type: 'quiz',
      title: `Level ${level} · ${worldName}`,
      questions: getLevelQuestions(level),
      context: `Level ${level}`,
      level,
      boss: level % 10 === 0,
    })
  }

  const openGame = (game) => {
    if (typeof openOverlay !== 'function') return
    openOverlay({ type: 'game', game })
  }

  const openTrivia = () => {
    if (typeof openOverlay !== 'function') return
    openOverlay({
      type: 'quiz',
      title: `${tier.label} Trivia`,
      questions: getTrivia(tier.tier, 10),
      context: `${tier.label} Trivia`,
    })
  }

  return (
    <Screen title="Play" eyebrow="CAMPAIGN & ARCADE">
      <Card className="relative overflow-hidden">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">The campaign</p>
        <h2 className="mt-1 text-xl font-bold tracking-tight">The Pilgrim&apos;s Path</h2>
        <p className="mt-1 text-xs text-muted">150 levels · 15 eras · 1,500 questions</p>
        <div className="mt-4">
          <ProgressBar value={(completed / 150) * 100} />
          <p className="mt-1.5 text-[11px] text-muted">{completed} of 150 levels completed</p>
        </div>
        <div className="mt-4 flex gap-2">
          <Stat icon="trophy" value={completed} label="Levels" />
          <Stat icon="star" value={totalStars} label="Stars" />
          <Stat icon="zap" value={xp} label="XP" />
        </div>
      </Card>

      <div className="mt-6">
        <SectionHeader title="Choose an era" subtitle="Ten levels in each world" icon="grid" />
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
          {worlds.map((name, index) => (
            <Chip
              key={index}
              active={index === worldIndex}
              aria-label={`World ${index + 1}: ${name}`}
              onClick={() => setSelectedWorld(index)}
            >
              W{index + 1}
            </Chip>
          ))}
        </div>
        <p className="mt-1 truncate text-[11px] font-semibold text-muted">
          World {worldIndex + 1} · {worldName}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {levels.map((level) => {
            const previousStars = starValue(starsByLevel[String(level - 1)])
            const locked = level > 1 && previousStars === 0
            const levelStars = starValue(starsByLevel[String(level)])
            const boss = level % 10 === 0
            return (
              <button
                key={level}
                type="button"
                disabled={locked}
                aria-label={`Level ${level}, ${worldName}${locked ? ', locked' : ''}`}
                onClick={() => openLevel(level)}
                className={`pressable flex min-h-[84px] flex-col justify-between rounded-xl border p-3 text-left ${
                  locked
                    ? 'border-line bg-soft text-muted'
                    : levelStars > 0
                      ? 'border-accent bg-accent text-accent-ink'
                      : 'border-line bg-bg text-ink'
                }`}
              >
                <span className="text-[16px] font-bold leading-none tabular-nums">{level}</span>
                <span className="w-full truncate text-[9px] font-semibold uppercase tracking-[0.08em] text-muted">
                  World {worldIndex + 1} · {worldName}
                </span>
                <span className="flex w-full items-center justify-between gap-1">
                  {locked ? <Icon name="lock" size={13} /> : <Stars count={levelStars} size={11} />}
                  {boss ? (
                    <span className="rounded border border-current px-1 py-0.5 text-[8px] font-black tracking-[0.12em]">
                      BOSS
                    </span>
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-6">
        <SectionHeader title="Memory Lab" subtitle="Recall verses with spaced repetition" icon="sparkles" />
        <Card>
          <button
            type="button"
            onClick={() => typeof openOverlay === 'function' && openOverlay({ type: 'memory' })}
            className="pressable flex w-full items-center gap-3 text-left"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface">
              <Icon name="sparkles" size={19} className="text-accent" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">Verse memory session</p>
              <p className="mt-0.5 text-[11px] text-muted">Review what is due, reveal, and rate your recall</p>
            </div>
            <Icon name="chevronRight" size={17} />
          </button>
        </Card>
      </div>

      <div className="mt-6">
        <SectionHeader title="Mistake Review Deck" subtitle="Turn wrong answers into mastery" icon="refresh" />
        <Card>
          <button
            type="button"
            onClick={() => typeof openOverlay === 'function' && openOverlay({ type: 'mistakes' })}
            className="pressable flex w-full items-center gap-3 text-left"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface">
              <Icon name="note" size={19} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{mistakes.length} questions in your deck</p>
              <p className="mt-0.5 text-[11px] text-muted">Review citations and quiz yourself again</p>
            </div>
            <Icon name="chevronRight" size={17} />
          </button>
        </Card>
      </div>

      <div className="mt-6">
        <SectionHeader title="Arcade" subtitle="Quick games, real Scripture" icon="playCircle" />
        <div className="grid grid-cols-2 gap-2.5">
          {games.map((game) => {
            const best = Number(gameScores[game.id])
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => openGame(game.id)}
                className="pressable flex min-h-[112px] flex-col justify-between rounded-2xl border border-line bg-surface p-3 text-left"
              >
                <Icon name={game.icon} size={20} />
                <span className="mt-3 text-xs font-bold leading-tight">{game.title}</span>
                <span className="mt-1 text-[10px] text-muted">
                  {Number.isFinite(best) && best > 0 ? `Best ${best}` : game.blurb}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-6">
        <SectionHeader title="Difficulty" subtitle="Sets your practice trivia tier" icon="settings" />
        <Card>
          <Segmented
            options={[
              { value: 0, label: 'Beginner' },
              { value: 1, label: 'Disciple' },
              { value: 2, label: 'Scholar' },
            ]}
            value={difficulty}
            onChange={(value) => setDifficulty(Number(value))}
          />
          <p className="mt-3 text-xs leading-relaxed text-muted">{tier.blurb}</p>
          <Btn size="sm" variant="outline" icon="playCircle" className="mt-3 w-full" onClick={openTrivia}>
            Play 10 {tier.label} questions
          </Btn>
        </Card>
      </div>
    </Screen>
  )
}
