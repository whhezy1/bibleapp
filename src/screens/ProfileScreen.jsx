import React, { useRef, useState } from 'react'
import { heroes, stories, totalChapters } from '../lib/data.js'
import { cancelDailyReminder, scheduleDailyReminder } from '../lib/native.js'
import { isSyncConfigured } from '../lib/sync.js'
import { FREEZE_COST, THEMES, THEME_LABELS, useApp } from '../lib/store.jsx'
import { Btn, Card, EmptyState, Icon, Screen, SectionHeader, Segmented, Stat } from '../components/ui.jsx'

const xpUnlocks = { sarah: 250, samuel: 500, stephen: 1000 }

function unlockRequirement(hero) {
  if (!hero) return ''
  if (xpUnlocks[hero.id]) return `Reach ${xpUnlocks[hero.id]} XP`
  const story = (Array.isArray(stories) ? stories : []).find((item) => item && item.heroId === hero.id)
  return story ? `Read “${story.title}”` : 'Read more stories'
}

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function snippet(body) {
  return String(body || '').replace(/\s+/g, ' ').trim().slice(0, 100)
}

export default function ProfileScreen({ openOverlay }) {
  const {
    state,
    syncStatus,
    setTheme,
    setDifficulty,
    toggleScholarMode,
    setCloudSync,
    syncNow,
    setReminderEnabled,
    setReminderTime,
    buyFreeze,
    exportState,
    importState,
    resetState,
  } = useApp()

  const fileRef = useRef(null)
  const [message, setMessage] = useState('')

  const heroList = Array.isArray(heroes) ? heroes : []
  const unlocked = Array.isArray(state.unlockedHeroes) ? state.unlockedHeroes : []
  const completedStories = Array.isArray(state.completedStories) ? state.completedStories : []
  const notes = Array.isArray(state.notes) ? state.notes : []
  const levelStars = state.levelStars && typeof state.levelStars === 'object' ? state.levelStars : {}
  const starredLevels = Object.values(levelStars).filter((value) => Number(value) >= 1).length
  const chapterGoal = Number(totalChapters) || 1189

  const downloadBackup = () => {
    try {
      const blob = new Blob([exportState()], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'selah-backup.json'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
      setMessage('Backup downloaded.')
    } catch {
      setMessage('Could not create a backup.')
    }
  }

  const restoreBackup = async (event) => {
    const file = event?.target?.files?.[0]
    if (event?.target) event.target.value = ''
    if (!file) return
    try {
      const text = typeof file.text === 'function'
        ? await file.text()
        : await new Promise((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result || ''))
          reader.onerror = () => reject(new Error('read failed'))
          reader.readAsText(file)
        })
      setMessage(importState(text) ? 'Backup restored.' : 'That file is not a valid backup.')
    } catch {
      setMessage('Could not read that file.')
    }
  }

  const toggleCloudSync = () => {
    if (!isSyncConfigured()) return
    setCloudSync(!state.cloudSync)
    setMessage(state.cloudSync ? 'Cloud sync turned off.' : 'Cloud sync turned on.')
  }

  const toggleReminder = async () => {
    const next = !state.reminderEnabled
    setReminderEnabled(next)
    if (next) {
      const ok = await scheduleDailyReminder(state.reminderTime)
      setMessage(ok ? 'Daily reminder scheduled.' : 'Notification permission was denied.')
    } else {
      await cancelDailyReminder()
      setMessage('Daily reminder turned off.')
    }
  }

  const resetProgress = () => {
    if (!window.confirm('Reset all progress? This cannot be undone.')) return
    resetState()
    setMessage('Progress reset.')
  }

  return (
    <Screen title="Profile" eyebrow="Your journey with God">
      <section>
        <SectionHeader title="At a Glance" subtitle="Every step is counted." icon="trophy" />
        <Card>
          <div className="grid grid-cols-2 gap-2">
            <Stat icon="zap" value={Number(state.xp) || 0} label="Manna XP" />
            <Stat icon="flame" value={Number(state.streak) || 0} label="Streak" />
            <Stat icon="shield" value={Number(state.bestStreak) || 0} label="Best streak" />
            <Stat icon="stories" value={completedStories.length} label="Stories read" />
            <Stat icon="star" value={starredLevels} label="Starred levels" />
            <Stat icon="bible" value={chapterGoal} label="Chapters goal" />
          </div>
        </Card>
      </section>

      <section className="mt-7">
        <SectionHeader title="Hall of Faith" subtitle={`${unlocked.length}/${heroList.length} portraits unlocked`} icon="hero" />
        <div className="grid grid-cols-2 gap-2.5">
          {heroList.map((hero) => {
            const isUnlocked = unlocked.includes(hero.id)
            return (
              <button
                key={hero.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => openOverlay({ type: 'hero', heroId: hero.id })}
                className={`pressable flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-line p-3 text-left ${isUnlocked ? 'bg-bg' : 'bg-surface'}`}
              >
                {isUnlocked ? (
                  <>
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-[9px] font-bold uppercase tracking-[0.12em] text-muted">{hero.era || 'Faith'}</span>
                      <Icon name="arrowRight" size={14} className="shrink-0 text-muted" />
                    </div>
                    <p className="mt-4 text-sm font-bold text-ink">{hero.name}</p>
                  </>
                ) : (
                  <>
                    <Icon name="lock" size={18} className="text-muted" />
                    <div>
                      <p className="text-xs font-bold text-muted">Locked</p>
                      <p className="mt-1 text-[10px] leading-snug text-muted">{unlockRequirement(hero)}</p>
                    </div>
                  </>
                )}
              </button>
            )
          })}
        </div>
      </section>

      <section className="mt-7">
        <SectionHeader
          title="Prayer & Study Journal"
          subtitle="Keep what God has spoken."
          icon="journal"
          action="New note"
          onAction={() => openOverlay({ type: 'note' })}
        />
        {notes.length ? (
          <div className="space-y-2.5">
            {notes.map((note, index) => (
              <button
                key={note.id || index}
                type="button"
                onClick={() => openOverlay({
                  type: 'note',
                  id: note.id,
                  reference: note.reference,
                  title: note.title,
                  body: note.body,
                })}
                className="pressable w-full rounded-2xl border border-line bg-bg p-4 text-left"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="truncate text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{note.reference || 'No reference'}</span>
                  <span className="shrink-0 text-[10px] text-muted">{formatDate(note.createdAt)}</span>
                </div>
                <p className="mt-2 truncate text-sm font-bold text-ink">{note.title || 'Untitled reflection'}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">{snippet(note.body)}</p>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="note"
            title="No notes yet"
            text="Write down a prayer, a question, or a verse you want to remember."
            action="Write a note"
            onAction={() => openOverlay({ type: 'note' })}
          />
        )}
      </section>

      <section className="mt-7">
        <SectionHeader title="Streak Freeze" subtitle="One missed day, forgiven." icon="shield" />
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-ink">{Number(state.freezes) || 0} freezes owned</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                A freeze protects your streak when you miss a day. One is used automatically.
              </p>
            </div>
            <Btn
              size="sm"
              icon="plus"
              disabled={(Number(state.xp) || 0) < FREEZE_COST}
              onClick={() => {
                if (buyFreeze()) setMessage('Streak freeze purchased.')
              }}
            >
              {FREEZE_COST} XP
            </Btn>
          </div>
        </Card>
      </section>

      <section className="mt-7">
        <SectionHeader title="Reading Settings" subtitle="Match the study to your season." icon="settings" />
        <Card>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Difficulty</p>
          <Segmented
            className="mt-2"
            options={[
              { value: 0, label: 'Beginner' },
              { value: 1, label: 'Disciple' },
              { value: 2, label: 'Scholar' },
            ]}
            value={Number(state.difficulty) || 0}
            onChange={(value) => setDifficulty(value)}
          />
          <button
            type="button"
            onClick={toggleScholarMode}
            className="pressable mt-3 flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-3 text-left"
          >
            <span>
              <span className="block text-[13px] font-semibold text-ink">Scholar mode</span>
              <span className="mt-0.5 block text-[11px] text-muted">Deeper notes and cross-references</span>
            </span>
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${state.scholarMode ? 'bg-accent text-accent-ink' : 'bg-surface text-muted'}`}>
              {state.scholarMode ? 'On' : 'Off'}
            </span>
          </button>
        </Card>
      </section>

      <section className="mt-7">
        <SectionHeader title="Appearance" subtitle="Orange or Black & Orange." icon="settings" />
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-ink">{THEME_LABELS[state.theme] || 'Orange'}</p>
              <p className="mt-1 text-[11px] text-muted">Current theme</p>
            </div>
            <span className="h-3 w-3 rounded-full border border-line bg-accent" aria-hidden="true" />
          </div>
          <Segmented
            className="mt-3"
            options={THEMES.map((value) => ({ value, label: THEME_LABELS[value] }))}
            value={state.theme}
            onChange={setTheme}
          />
        </Card>
      </section>

      <section className="mt-7">
        <SectionHeader title="Your Data" subtitle="Local by default; sync is opt-in." icon="download" />
        <Card>
          <div className="flex flex-wrap gap-2">
            <Btn size="sm" variant="outline" icon="download" onClick={downloadBackup}>Download backup</Btn>
            <Btn size="sm" variant="outline" icon="upload" onClick={() => fileRef.current?.click()}>Restore backup</Btn>
            <Btn size="sm" variant="ghost" icon="refresh" onClick={resetProgress}>Reset progress</Btn>
            <Btn size="sm" variant="ghost" icon="info" onClick={() => window.dispatchEvent(new CustomEvent('selah:shortcuts'))}>Shortcuts</Btn>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={restoreBackup}
          />

          <div className="mt-4 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-ink">Cloud sync</p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {isSyncConfigured()
                    ? `Supabase · ${state.cloudSync ? syncStatus : 'off'}`
                    : 'Add Supabase keys to enable'}
                </p>
              </div>
              <button
                type="button"
                disabled={!isSyncConfigured()}
                onClick={toggleCloudSync}
                aria-label={state.cloudSync ? 'Turn off cloud sync' : 'Turn on cloud sync'}
                className={`pressable flex h-8 w-8 shrink-0 items-center justify-center rounded-full border disabled:opacity-40 ${state.cloudSync ? 'border-accent bg-accent text-accent-ink' : 'border-line text-muted'}`}
              >
                <Icon name={state.cloudSync ? 'check' : 'x'} size={14} />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Btn
                size="sm"
                variant="outline"
                icon="refresh"
                disabled={!state.cloudSync || !isSyncConfigured() || syncStatus === 'syncing'}
                onClick={async () => {
                  await syncNow()
                  setMessage('Sync finished.')
                }}
              >
                Sync now
              </Btn>
              <span className="text-[10px] text-muted">Last-write-wins across devices</span>
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-ink">Daily verse reminder</p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {state.reminderEnabled ? `Notifies at ${state.reminderTime}` : 'A quiet nudge each morning'}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleReminder}
                aria-label={state.reminderEnabled ? 'Turn off reminder' : 'Turn on reminder'}
                className={`pressable flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${state.reminderEnabled ? 'border-accent bg-accent text-accent-ink' : 'border-line text-muted'}`}
              >
                <Icon name={state.reminderEnabled ? 'check' : 'x'} size={14} />
              </button>
            </div>
            {state.reminderEnabled ? (
              <input
                type="time"
                value={state.reminderTime}
                onChange={(event) => setReminderTime(event.target.value)}
                className="mt-2 w-full rounded-xl border border-line bg-bg px-3 py-2 text-[12px] text-ink outline-none focus:border-accent"
              />
            ) : null}
          </div>

          {message ? <p className="mt-3 text-[11px] font-semibold text-muted" role="status">{message}</p> : null}
        </Card>
      </section>
    </Screen>
  )
}
