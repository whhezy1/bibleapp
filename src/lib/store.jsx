import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { dayKey } from './data.js'
import { isSyncConfigured, syncState } from './sync.js'
import { isNativePlatform, readNative, readStore, writeNative, writeStore } from './storage.js'
import { scheduleDailyReminder } from './native.js'

export const STORAGE_KEY = 'selah_state_v1'
export const DAILY_GOAL = 5
export const FREEZE_COST = 150

export const THEMES = ['orange', 'black']
export const THEME_LABELS = { orange: 'Orange', black: 'Black & Orange' }

function normalizeTheme(value) {
  return THEMES.includes(value) ? value : 'orange'
}

const defaults = {
  theme: 'orange',
  difficulty: 0,
  scholarMode: false,
  xp: 0,
  hearts: 3,
  streak: 1,
  bestStreak: 1,
  dailyReads: 0,
  lastActiveDate: null,
  freezes: 0,
  completedStories: [],
  bookmarks: [],
  highlights: [],
  bookmarkLabels: {},
  memoryProgress: {},
  activity: {},
  history: [],
  unlockedHeroes: [],
  notes: [],
  levelStars: {},
  levelScores: {},
  gameScores: {},
  mistakes: [],
  planProgress: {},
  wordleDate: '',
  wordleWord: '',
  wordleGuesses: [],
  cloudSync: false,
  reminderEnabled: false,
  reminderTime: '08:00',
  updatedAt: new Date(0).toISOString(),
}

const milestoneHeroes = { sarah: 250, samuel: 500, stephen: 1000 }

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function logActivity(draft, patch = {}) {
  const key = dayKey()
  const entry = draft.activity[key] || { reads: 0, xp: 0, quizzes: 0 }
  Object.entries(patch).forEach(([field, amount]) => {
    entry[field] = Math.max(0, (Number(entry[field]) || 0) + Number(amount || 0))
  })
  draft.activity[key] = entry
}

function normalizeState(parsed) {
  if (!parsed || typeof parsed !== 'object') return { ...defaults }
  return {
    ...defaults,
    ...parsed,
    theme: normalizeTheme(parsed.theme),
    difficulty: Number.isFinite(parsed.difficulty) ? Math.min(2, Math.max(0, parsed.difficulty)) : 0,
    xp: Number.isFinite(parsed.xp) ? Math.max(0, parsed.xp) : 0,
    hearts: Number.isFinite(parsed.hearts) ? Math.min(3, Math.max(0, parsed.hearts)) : 3,
    streak: Number.isFinite(parsed.streak) ? Math.max(0, parsed.streak) : 1,
    bestStreak: Number.isFinite(parsed.bestStreak) ? Math.max(0, parsed.bestStreak) : 1,
    dailyReads: Number.isFinite(parsed.dailyReads) ? Math.max(0, parsed.dailyReads) : 0,
    freezes: Number.isFinite(parsed.freezes) ? Math.max(0, parsed.freezes) : 0,
    completedStories: asArray(parsed.completedStories).map(String),
    bookmarks: asArray(parsed.bookmarks).map(String),
    highlights: asArray(parsed.highlights).map(String),
    bookmarkLabels: asObject(parsed.bookmarkLabels),
    memoryProgress: asObject(parsed.memoryProgress),
    activity: asObject(parsed.activity),
    history: asArray(parsed.history).filter((item) => item && typeof item === 'object').slice(0, 12),
    unlockedHeroes: asArray(parsed.unlockedHeroes).map(String),
    notes: asArray(parsed.notes)
      .filter((note) => note && typeof note === 'object')
      .map((note) => ({ ...note, tags: asArray(note.tags).map(String), pinned: Boolean(note.pinned) })),
    levelStars: asObject(parsed.levelStars),
    levelScores: asObject(parsed.levelScores),
    gameScores: asObject(parsed.gameScores),
    mistakes: asArray(parsed.mistakes).filter((item) => item && typeof item === 'object'),
    planProgress: asObject(parsed.planProgress),
    wordleGuesses: asArray(parsed.wordleGuesses).map(String),
    cloudSync: Boolean(parsed.cloudSync),
    reminderEnabled: Boolean(parsed.reminderEnabled),
    reminderTime: /^\d{1,2}:\d{2}$/.test(String(parsed.reminderTime || '')) ? parsed.reminderTime : '08:00',
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date(0).toISOString(),
  }
}

function loadState() {
  try {
    const raw = readStore(STORAGE_KEY)
    if (!raw) return { ...defaults }
    return rollover(normalizeState(JSON.parse(raw)))
  } catch {
    return { ...defaults }
  }
}

function rollover(state) {
  const today = dayKey()
  if (state.lastActiveDate === today) return state
  let streak = state.streak || 0
  let freezes = state.freezes || 0
  if (state.lastActiveDate) {
    const previous = new Date(`${state.lastActiveDate}T00:00:00`)
    if (!Number.isNaN(previous.getTime())) {
      const diff = Math.floor((new Date(`${today}T00:00:00`) - previous) / 86400000)
      if (diff > 1) {
        if (freezes > 0) {
          freezes -= 1
        } else {
          streak = 0
        }
      }
      if (diff === 1) streak += 1
      if (diff === 0) streak = Math.max(1, streak)
    } else {
      streak = 1
    }
  } else {
    streak = 1
  }
  return {
    ...state,
    streak,
    bestStreak: Math.max(streak, state.bestStreak || 0),
    freezes,
    hearts: 3,
    dailyReads: 0,
    lastActiveDate: today,
  }
}

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [state, setState] = useState(loadState)
  const [revision, setRevision] = useState(0)
  const [syncStatus, setSyncStatus] = useState('idle')
  const stateRef = useRef(state)
  const didInitialSync = useRef(false)
  stateRef.current = state

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      const themeColors = { orange: '#fff8f0', black: '#000000' }
      meta.setAttribute('content', themeColors[state.theme] || '#fff8f0')
    }
    const serialized = JSON.stringify(state)
    writeStore(STORAGE_KEY, serialized)
    if (isNativePlatform) writeNative(STORAGE_KEY, serialized)
  }, [state])

  useEffect(() => {
    if (!isNativePlatform) return undefined
    let active = true
    readNative(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return
        setState((current) => {
          const incoming = normalizeState(JSON.parse(raw))
          const currentTime = Date.parse(current.updatedAt || '') || 0
          return Date.parse(incoming.updatedAt || '') > currentTime ? rollover(incoming) : current
        })
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const applyRemoteState = useCallback((incoming) => {
    setState(() => ({
      ...normalizeState(incoming),
      cloudSync: true,
      updatedAt: incoming?.updatedAt || new Date().toISOString(),
    }))
  }, [])

  const runSync = useCallback(async () => {
    const current = stateRef.current
    if (!current.cloudSync || !isSyncConfigured()) return
    setSyncStatus('syncing')
    try {
      const result = await syncState(current)
      if (result.direction === 'pull') applyRemoteState(result.state)
      else if (result.direction === 'push') {
        setState((previous) => ({ ...previous, updatedAt: result.updatedAt }))
      }
      setSyncStatus('synced')
    } catch {
      setSyncStatus('offline')
    }
  }, [applyRemoteState])

  useEffect(() => {
    if (didInitialSync.current || !state.cloudSync || !isSyncConfigured()) return
    didInitialSync.current = true
    runSync()
  }, [state.cloudSync, runSync])

  useEffect(() => {
    if (!state.cloudSync || revision === 0 || !isSyncConfigured()) return undefined
    const timer = window.setTimeout(() => runSync(), 2000)
    return () => window.clearTimeout(timer)
  }, [state.cloudSync, revision, runSync])

  useEffect(() => {
    const onOnline = () => {
      if (stateRef.current.cloudSync) runSync()
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [runSync])

  useEffect(() => {
    if (!isNativePlatform || !state.reminderEnabled) return
    scheduleDailyReminder(state.reminderTime)
  }, [state.reminderEnabled, state.reminderTime])

  const update = useCallback((mutator) => {
    setState((previous) => {
      const draft = JSON.parse(JSON.stringify(previous))
      mutator(draft)
      draft.updatedAt = new Date().toISOString()
      return draft
    })
    setRevision((value) => value + 1)
  }, [])

  const actions = useMemo(() => {
    const addXp = (amount) => {
      const value = Math.max(0, Math.round(Number(amount) || 0))
      update((draft) => {
        draft.xp += value
        logActivity(draft, { xp: value })
        Object.entries(milestoneHeroes).forEach(([hero, threshold]) => {
          if (draft.xp >= threshold && !draft.unlockedHeroes.includes(hero)) {
            draft.unlockedHeroes.push(hero)
          }
        })
      })
    }

    return {
      update,
      setTheme: (theme) => update((draft) => { draft.theme = normalizeTheme(theme) }),
      cycleTheme: () => update((draft) => {
        const index = THEMES.indexOf(draft.theme)
        draft.theme = THEMES[(index + 1) % THEMES.length]
      }),
      toggleTheme: () => update((draft) => {
        const index = THEMES.indexOf(draft.theme)
        draft.theme = THEMES[(index + 1) % THEMES.length]
      }),
      setCloudSync: (enabled) => update((draft) => { draft.cloudSync = Boolean(enabled) }),
      setReminderEnabled: (enabled) => update((draft) => { draft.reminderEnabled = Boolean(enabled) }),
      setReminderTime: (time) => update((draft) => {
        draft.reminderTime = /^\d{1,2}:\d{2}$/.test(String(time || '')) ? time : '08:00'
      }),
      syncNow: () => runSync(),
      setDifficulty: (value) => update((draft) => { draft.difficulty = Math.min(2, Math.max(0, Number(value) || 0)) }),
      toggleScholarMode: () => update((draft) => { draft.scholarMode = !draft.scholarMode }),
      addXp,
      loseHeart: () => update((draft) => { draft.hearts = Math.max(0, draft.hearts - 1) }),
      refillHearts: () => update((draft) => { draft.hearts = 3 }),
      toggleBookmark: (reference) => {
        let added = false
        update((draft) => {
          const index = draft.bookmarks.indexOf(reference)
          if (index >= 0) draft.bookmarks.splice(index, 1)
          else { draft.bookmarks.push(reference); added = true }
        })
        return added
      },
      toggleHighlight: (reference) => update((draft) => {
        const index = draft.highlights.indexOf(reference)
        if (index >= 0) draft.highlights.splice(index, 1)
        else draft.highlights.push(reference)
      }),
      setBookmarkLabel: (reference, label) => update((draft) => {
        const clean = String(label || '').trim()
        if (clean) draft.bookmarkLabels[reference] = clean
        else delete draft.bookmarkLabels[reference]
      }),
      recordRead: () => update((draft) => {
        draft.dailyReads = (Number(draft.dailyReads) || 0) + 1
        logActivity(draft, { reads: 1 })
      }),
      recordHistory: (entry) => {
        if (!entry || !entry.id) return
        update((draft) => {
          const clean = { ...entry, at: entry.at || new Date().toISOString() }
          draft.history = [clean, ...draft.history.filter((item) => item.id !== clean.id)].slice(0, 12)
        })
      },
      recordMemory: (reference, known) => update((draft) => {
        const previous = draft.memoryProgress[reference] || { box: 0, due: 0 }
        const box = known ? Math.min(4, (Number(previous.box) || 0) + 1) : 0
        const intervals = [0, 1, 3, 7, 14]
        const due = dayKey(new Date(Date.now() + intervals[box] * 86400000))
        draft.memoryProgress[reference] = { box, due }
        if (known) logActivity(draft, { xp: 2 })
      }),
      completeStory: (story) => {
        if (!story || state.completedStories.includes(story.id)) return null
        let unlocked = null
        update((draft) => {
          if (draft.completedStories.includes(story.id)) return
          draft.completedStories.push(story.id)
          draft.xp += 25
          draft.dailyReads += 1
          logActivity(draft, { reads: 1, xp: 25 })
          if (story.heroId && !draft.unlockedHeroes.includes(story.heroId)) {
            draft.unlockedHeroes.push(story.heroId)
            unlocked = story.heroId
          }
          Object.entries(milestoneHeroes).forEach(([hero, threshold]) => {
            if (draft.xp >= threshold && !draft.unlockedHeroes.includes(hero)) draft.unlockedHeroes.push(hero)
          })
        })
        return unlocked
      },
      completePlanDay: (planId, day) => update((draft) => {
        const days = draft.planProgress[planId] || []
        if (days.includes(day)) return
        draft.planProgress[planId] = [...days, day]
        draft.xp += 10
        draft.dailyReads += 1
        logActivity(draft, { reads: 1, xp: 10 })
      }),
      saveLevelResult: (level, correct, total, stars) => update((draft) => {
        const key = String(level)
        draft.levelStars[key] = Math.max(Number(draft.levelStars[key]) || 0, stars)
        draft.levelScores[key] = Math.max(Number(draft.levelScores[key]) || 0, correct)
        if (total > 0) {
          const earned = Math.round(correct * 4 + stars * 5 + (level % 10 === 0 ? 25 : 0))
          draft.xp += earned
          logActivity(draft, { quizzes: 1, xp: earned })
        }
      }),
      recordMistake: (question, context) => update((draft) => {
        if (!question || !question.prompt) return
        if (draft.mistakes.some((item) => item.prompt === question.prompt)) return
        draft.mistakes.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          prompt: question.prompt,
          options: question.options || [],
          answerIndex: question.answerIndex,
          citation: question.citation || '',
          explanation: question.explanation || '',
          context: context || 'Review',
          at: new Date().toISOString(),
        })
        if (draft.mistakes.length > 100) draft.mistakes = draft.mistakes.slice(-100)
      }),
      clearMistakes: () => update((draft) => { draft.mistakes = [] }),
      removeMistake: (id) => update((draft) => { draft.mistakes = draft.mistakes.filter((item) => item.id !== id) }),
      addNote: (note) => update((draft) => {
        draft.notes.unshift({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          reference: note.reference || '',
          title: note.title || 'Untitled reflection',
          body: note.body || '',
          answered: Boolean(note.answered),
          tags: Array.isArray(note.tags) ? note.tags.map(String) : [],
          pinned: Boolean(note.pinned),
          createdAt: new Date().toISOString(),
        })
      }),
      updateNote: (id, patch) => update((draft) => {
        const note = draft.notes.find((item) => item.id === id)
        if (note) Object.assign(note, patch)
      }),
      deleteNote: (id) => update((draft) => { draft.notes = draft.notes.filter((item) => item.id !== id) }),
      unlockHero: (id) => update((draft) => { if (id && !draft.unlockedHeroes.includes(id)) draft.unlockedHeroes.push(id) }),
      setGameScore: (game, score) => update((draft) => {
        draft.gameScores[game] = Math.max(Number(draft.gameScores[game]) || 0, Math.round(score) || 0)
      }),
      setWordle: (payload) => update((draft) => {
        draft.wordleDate = payload.date || ''
        draft.wordleWord = payload.word || ''
        draft.wordleGuesses = Array.isArray(payload.guesses) ? payload.guesses : []
      }),
      buyFreeze: () => {
        if (state.xp < FREEZE_COST) return false
        update((draft) => {
          if (draft.xp < FREEZE_COST) return
          draft.xp -= FREEZE_COST
          draft.freezes += 1
        })
        return true
      },
      exportState: () => JSON.stringify(state, null, 2),
      importState: (raw) => {
        try {
          const parsed = JSON.parse(raw)
          if (!parsed || typeof parsed !== 'object') return false
          setState({
            ...rollover(normalizeState(parsed)),
            updatedAt: new Date().toISOString(),
          })
          setRevision((value) => value + 1)
          return true
        } catch {
          return false
        }
      },
      resetState: () => {
        setState({
          ...defaults,
          lastActiveDate: dayKey(),
          updatedAt: new Date().toISOString(),
        })
        setRevision((value) => value + 1)
      },
    }
  }, [state, update, runSync])

  const value = useMemo(() => ({ state, syncStatus, ...actions }), [state, syncStatus, actions])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
