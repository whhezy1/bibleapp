import React, { useCallback, useEffect, useState } from 'react'
import BrandMark from './components/BrandMark.jsx'
import StartupSplash from './components/StartupSplash.jsx'
import { Btn, Icon, Modal } from './components/ui.jsx'
import { getStory, plans } from './lib/data.js'
import { applyStatusBar, exitApp, listenForBackButton } from './lib/native.js'
import { THEME_LABELS, useApp } from './lib/store.jsx'
import TodayScreen from './screens/TodayScreen.jsx'
import StoriesScreen from './screens/StoriesScreen.jsx'
import BibleScreen from './screens/BibleScreen.jsx'
import PlayScreen from './screens/PlayScreen.jsx'
import ProfileScreen from './screens/ProfileScreen.jsx'
import StoryReader from './screens/StoryReader.jsx'
import ChapterReader from './screens/ChapterReader.jsx'
import QuizRunner from './screens/QuizRunner.jsx'
import GameOverlay from './screens/GameOverlay.jsx'
import NoteEditor from './screens/NoteEditor.jsx'
import PlanOverlay from './screens/PlanOverlay.jsx'
import ShareCard from './screens/ShareCard.jsx'
import HeroCard from './screens/HeroCard.jsx'
import MistakeDeck from './screens/MistakeDeck.jsx'
import SearchOverlay from './screens/SearchOverlay.jsx'
import MemoryOverlay from './screens/MemoryOverlay.jsx'

const tabs = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'stories', label: 'Stories', icon: 'stories' },
  { id: 'bible', label: 'Bible', icon: 'bible' },
  { id: 'play', label: 'Play', icon: 'play' },
  { id: 'profile', label: 'Profile', icon: 'user' },
]

function historyEntry(next) {
  if (!next || typeof next !== 'object') return null
  if (next.type === 'chapter' && next.book) {
    return {
      id: `chapter-${next.book}-${next.number}`,
      type: 'chapter',
      title: `${next.book} ${next.number}`,
      book: next.book,
      number: next.number,
    }
  }
  if (next.type === 'story' && next.storyId) {
    const story = getStory(next.storyId)
    return story ? { id: `story-${story.id}`, type: 'story', title: story.title, storyId: story.id } : null
  }
  if (next.type === 'plan' && next.planId) {
    const plan = plans.find((item) => item && item.id === next.planId)
    return plan ? { id: `plan-${plan.id}`, type: 'plan', title: plan.title, planId: plan.id } : null
  }
  return null
}

export default function App() {
  const [tab, setTab] = useState('today')
  const [overlay, setOverlay] = useState(null)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [selectedVerseRef, setSelectedVerseRef] = useState('')
  const [booting, setBooting] = useState(true)
  const finishBoot = useCallback(() => setBooting(false), [])
  const { state, cycleTheme, toggleBookmark, recordHistory } = useApp()

  const openOverlay = useCallback((next) => {
    setOverlay(next || null)
    const entry = historyEntry(next)
    if (entry) recordHistory(entry)
  }, [recordHistory])
  const closeOverlay = useCallback(() => setOverlay(null), [])

  useEffect(() => {
    const onVerse = (event) => setSelectedVerseRef(String(event.detail || ''))
    const onShortcuts = () => setShortcutsOpen(true)
    window.addEventListener('selah:verse-selected', onVerse)
    window.addEventListener('selah:shortcuts', onShortcuts)
    return () => {
      window.removeEventListener('selah:verse-selected', onVerse)
      window.removeEventListener('selah:shortcuts', onShortcuts)
    }
  }, [])

  useEffect(() => {
    const onKey = (event) => {
      const target = event.target
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return
      if (event.key === '?') {
        setShortcutsOpen(true)
        return
      }
      if (event.key === '/') {
        event.preventDefault()
        openOverlay({ type: 'search' })
        return
      }
      if (event.key.toLowerCase() === 't') {
        cycleTheme()
        return
      }
      if (selectedVerseRef && event.key.toLowerCase() === 'b') {
        toggleBookmark(selectedVerseRef)
        return
      }
      if (selectedVerseRef && event.key.toLowerCase() === 'n') {
        openOverlay({ type: 'note', reference: selectedVerseRef, title: selectedVerseRef })
        return
      }
      if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && overlay?.type === 'chapter') {
        event.preventDefault()
        window.dispatchEvent(new CustomEvent('selah:chapter-nav', { detail: event.key === 'ArrowRight' ? 1 : -1 }))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cycleTheme, openOverlay, overlay?.type, selectedVerseRef, toggleBookmark])

  useEffect(() => {
    applyStatusBar(state.theme)
  }, [state.theme])

  useEffect(() => {
    let remove = () => {}
    let active = true
    listenForBackButton(async ({ canGoBack }) => {
      if (overlay) closeOverlay()
      else if (shortcutsOpen) setShortcutsOpen(false)
      else if (tab !== 'today') setTab('today')
      else if (canGoBack) window.history.back()
      else await exitApp()
    }).then((detach) => {
      if (active) remove = detach
      else detach()
    })
    return () => {
      active = false
      remove()
    }
  }, [overlay, shortcutsOpen, tab, closeOverlay])

  const screens = {
    today: <TodayScreen openOverlay={openOverlay} setTab={setTab} />,
    stories: <StoriesScreen openOverlay={openOverlay} />,
    bible: <BibleScreen openOverlay={openOverlay} />,
    play: <PlayScreen openOverlay={openOverlay} />,
    profile: <ProfileScreen openOverlay={openOverlay} />,
  }

  return (
    <div className="app-viewport flex w-full items-center justify-center overflow-hidden bg-surface text-ink md:p-6">
      <div className="app-shell relative flex w-full flex-col overflow-hidden bg-bg text-ink md:h-[min(852px,calc(100dvh-48px))] md:w-[393px] md:rounded-[54px] md:border-[10px] md:border-[#0b0b0b] md:shadow-[0_30px_90px_rgba(0,0,0,0.45)]">
        <div className="pointer-events-none absolute left-1/2 top-2.5 z-[60] hidden h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-[#080808] md:block" />
        {booting ? <StartupSplash onDone={finishBoot} duration={2600} /> : null}
        <div className="hidden h-11 shrink-0 items-center justify-between px-7 pt-1 text-[11px] font-semibold text-ink md:flex">
          <span className="tabular-nums">9:41</span>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="flex items-end gap-[2px]">
              <span className="h-[4px] w-[3px] rounded-[1px] bg-ink" />
              <span className="h-[6px] w-[3px] rounded-[1px] bg-ink" />
              <span className="h-[8px] w-[3px] rounded-[1px] bg-ink" />
              <span className="h-[10px] w-[3px] rounded-[1px] bg-ink" />
            </span>
            <svg width="15" height="11" viewBox="0 0 15 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M1 3.5a9 9 0 0 1 13 0" />
              <path d="M3.5 6a5.5 5.5 0 0 1 8 0" />
              <path d="M6 8.5a2 2 0 0 1 3 0" />
            </svg>
            <span className="flex h-[11px] w-[21px] items-center rounded-[3px] border border-ink px-[2px]">
              <span className="h-[6px] w-full rounded-[1px] bg-ink" />
            </span>
          </div>
        </div>
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 pb-3 pt-[max(12px,env(safe-area-inset-top))] max-[360px]:gap-1.5 max-[360px]:px-2">
          <div className="flex shrink-0 items-center gap-2 max-[360px]:gap-1.5">
            <button
              type="button"
              onClick={() => openOverlay({ type: 'search' })}
              aria-label="Search Scripture"
              className="pressable flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg text-ink max-[360px]:h-8 max-[360px]:w-8"
            >
              <Icon name="search" size={17} />
            </button>
            <div className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1.5 text-[11px] font-bold max-[360px]:px-2 max-[360px]:py-1">
              <Icon name="flame" size={13} />
              <span className="tabular-nums">{state.streak}</span>
            </div>
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Switch theme (current: ${THEME_LABELS[state.theme] || 'Orange'})`}
              className="pressable flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg text-ink max-[360px]:h-8 max-[360px]:w-8"
            >
              <Icon name={state.theme === 'black' ? 'sun' : 'moon'} size={17} />
            </button>
          </div>
          <div className="flex min-w-0 items-center justify-end gap-2 text-right">
            <BrandMark className="h-8 w-8 shrink-0 max-[360px]:h-7 max-[360px]:w-7" />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-black leading-none tracking-[0.24em] max-[360px]:text-[13px] max-[360px]:tracking-[0.16em]">SELAH</p>
              <p className="mt-1 truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-muted max-[360px]:hidden">Bible · Stories · Study</p>
            </div>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">{screens[tab] || screens.today}</main>

        <nav className="shrink-0 border-t border-line bg-bg pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 md:pb-5">
          <div className="flex items-stretch justify-around px-1">
            {tabs.map((item) => {
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setTab(item.id); closeOverlay() }}
                  className={`pressable flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-2 ${active ? 'bg-accent text-accent-ink' : 'text-muted'}`}
                >
                  <Icon name={item.icon} size={19} />
                  <span className="text-[10px] font-semibold tracking-tight">{item.label}</span>
                </button>
              )
            })}
          </div>
        </nav>
        <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-[60] hidden h-[4px] w-[126px] -translate-x-1/2 rounded-full bg-ink/60 md:block" />

        {overlay?.type === 'search' ? <SearchOverlay onClose={closeOverlay} openOverlay={openOverlay} /> : null}
        {overlay?.type === 'story' ? <StoryReader storyId={overlay.storyId} onClose={closeOverlay} openOverlay={openOverlay} /> : null}
        {overlay?.type === 'chapter' ? <ChapterReader book={overlay.book} number={overlay.number} onClose={closeOverlay} openOverlay={openOverlay} /> : null}
        {overlay?.type === 'quiz' ? <QuizRunner config={overlay} onClose={closeOverlay} openOverlay={openOverlay} /> : null}
        {overlay?.type === 'game' ? <GameOverlay game={overlay.game} onClose={closeOverlay} openOverlay={openOverlay} /> : null}
        {overlay?.type === 'note' ? <NoteEditor initial={overlay} onClose={closeOverlay} /> : null}
        {overlay?.type === 'memory' ? <MemoryOverlay onClose={closeOverlay} /> : null}
        {overlay?.type === 'plan' ? <PlanOverlay planId={overlay.planId} onClose={closeOverlay} /> : null}
        {overlay?.type === 'share' ? <ShareCard reference={overlay.reference} text={overlay.text} onClose={closeOverlay} /> : null}
        {overlay?.type === 'hero' ? <HeroCard heroId={overlay.heroId} onClose={closeOverlay} /> : null}
        {overlay?.type === 'mistakes' ? <MistakeDeck onClose={closeOverlay} openOverlay={openOverlay} /> : null}

        <Modal
          open={shortcutsOpen}
          onClose={() => setShortcutsOpen(false)}
          eyebrow="Desktop shortcuts"
          title="Move faster"
          footer={<Btn size="sm" variant="outline" onClick={() => setShortcutsOpen(false)}>Done</Btn>}
        >
          <div className="space-y-2 text-[12px]">
            {[
              ['/', 'Search Scripture'],
              ['T', 'Cycle Orange → Black & Orange'],
              ['B', 'Bookmark the selected verse'],
              ['N', 'Note on the selected verse'],
              ['← / →', 'Previous or next chapter'],
              ['Space', 'Reveal a memory card'],
              ['?', 'Show this list'],
            ].map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-b-0">
                <span className="text-muted">{label}</span>
                <kbd className="rounded border border-line bg-surface px-2 py-1 text-[10px] font-bold">{key}</kbd>
              </div>
            ))}
          </div>
        </Modal>
      </div>
    </div>
  )
}
