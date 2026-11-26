import React, { useEffect, useRef, useState } from 'react'
import { Btn, Card, EmptyState, Icon, IconBtn } from '../components/ui.jsx'
import { books, getChapter } from '../lib/data.js'
import { crossReferencesFor, wordStudiesFor } from '../lib/study.js'
import { haptic } from '../lib/native.js'
import { narrate, narrationSupported, stopNarration } from '../lib/speech.js'
import { readStore, writeStore } from '../lib/storage.js'
import { useApp } from '../lib/store.jsx'

const FONT_KEY = 'selah_font_size'
const FONT_SIZES = [15, 17, 19, 21]

function readFontSize() {
  try {
    const value = Number(readStore(FONT_KEY))
    return FONT_SIZES.includes(value) ? value : 17
  } catch {
    return 17
  }
}

function verseNumber(reference) {
  const parts = String(reference || '').split(':')
  return parts[parts.length - 1] || ''
}

const BOOKMARK_LABELS = ['', 'Favorites', 'Study', 'Memorize']

export default function ChapterReader({ book, number, onClose, openOverlay }) {
  const { state, toggleBookmark, toggleHighlight, setBookmarkLabel, recordRead } = useApp()
  const [fontSize, setFontSize] = useState(readFontSize)
  const [selectedReference, setSelectedReference] = useState(null)
  const [speaking, setSpeaking] = useState(false)
  const [supported] = useState(() => narrationSupported())
  const loggedRef = useRef('')
  const adjacentRef = useRef(null)

  const bookName = typeof book === 'string' ? book : book?.name || ''
  const bookInfo = books.find((item) => item.name === bookName || item.abbreviation === bookName) || null
  const chapterNumber = Number(number)
  const isValid = Boolean(bookInfo)
    && Number.isInteger(chapterNumber)
    && chapterNumber >= 1
    && chapterNumber <= Number(bookInfo?.chapters || 0)
  const chapter = isValid ? getChapter(bookInfo.name, chapterNumber) : null

  const verses = Array.isArray(chapter?.verses)
    ? chapter.verses.filter((verse) => verse && verse.reference && verse.text)
    : []
  const bookmarks = Array.isArray(state?.bookmarks) ? state.bookmarks : []
  const highlights = Array.isArray(state?.highlights) ? state.highlights : []
  const labels = state?.bookmarkLabels && typeof state.bookmarkLabels === 'object' ? state.bookmarkLabels : {}
  const featuredVerse = verses.find((verse) => verse.reference === selectedReference) || verses[0] || null
  const featuredBookmarked = Boolean(featuredVerse && bookmarks.includes(featuredVerse.reference))
  const featuredHighlighted = Boolean(featuredVerse && highlights.includes(featuredVerse.reference))
  const featuredLabel = featuredVerse ? labels[featuredVerse.reference] || '' : ''
  const crossReferences = state?.scholarMode && featuredVerse ? crossReferencesFor(featuredVerse.reference) : []
  const wordStudies = state?.scholarMode && featuredVerse ? wordStudiesFor(featuredVerse.reference) : []
  const hasPrevious = isValid && chapterNumber > 1
  const hasNext = isValid && chapterNumber < Number(bookInfo.chapters)

  useEffect(() => {
    try {
      writeStore(FONT_KEY, String(fontSize))
    } catch {
      // Storage may be unavailable; the in-memory size still updates.
    }
  }, [fontSize])

  const changeFontSize = (delta) => {
    const index = FONT_SIZES.indexOf(fontSize)
    setFontSize(FONT_SIZES[Math.min(FONT_SIZES.length - 1, Math.max(0, (index < 0 ? 1 : index) + delta))])
  }

  const openAdjacent = (delta) => {
    const next = chapterNumber + delta
    if (!isValid || next < 1 || next > Number(bookInfo.chapters)) return
    openOverlay({ type: 'chapter', book: bookInfo.name, number: next })
  }
  adjacentRef.current = openAdjacent

  useEffect(() => {
    const key = `${bookName}-${chapterNumber}`
    if (isValid && loggedRef.current !== key) {
      loggedRef.current = key
      recordRead()
    }
  }, [bookName, chapterNumber, isValid, recordRead])

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('selah:verse-selected', { detail: featuredVerse?.reference || '' }))
    return () => window.dispatchEvent(new CustomEvent('selah:verse-selected', { detail: '' }))
  }, [featuredVerse?.reference])

  useEffect(() => {
    const navigate = (event) => adjacentRef.current?.(event.detail)
    window.addEventListener('selah:chapter-nav', navigate)
    return () => window.removeEventListener('selah:chapter-nav', navigate)
  }, [])

  useEffect(() => () => stopNarration(), [])

  const toggleNarration = () => {
    if (speaking) {
      stopNarration()
      setSpeaking(false)
      return
    }
    const text = verses.map((verse) => verse.text).join(' ')
    setSpeaking(Boolean(narrate(` ${chapter?.reference || ''}. ${text}`, () => setSpeaking(false))))
  }

  const cycleLabel = () => {
    if (!featuredVerse) return
    const index = BOOKMARK_LABELS.indexOf(featuredLabel)
    setBookmarkLabel(featuredVerse.reference, BOOKMARK_LABELS[(index + 1) % BOOKMARK_LABELS.length])
  }

  const shareVerse = (verse) => {
    if (!verse) return
    setSelectedReference(verse.reference)
    openOverlay({ type: 'share', reference: verse.reference, text: verse.text })
  }

  const topBar = (
    <div className="sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b border-line bg-bg px-3 py-2">
      <IconBtn name="x" label="Close chapter" onClick={onClose} size={17} className="h-9 w-9 shrink-0" />
      <h1 className="min-w-0 flex-1 truncate text-center text-[13px] font-bold tracking-tight text-ink">
        {chapter?.reference || `${bookName} ${number || ''}`.trim() || 'Chapter'}
      </h1>
      <IconBtn
        name={speaking ? 'pause' : 'volume'}
        label={speaking ? 'Stop read aloud' : 'Read chapter aloud'}
        onClick={toggleNarration}
        disabled={!supported || !verses.length}
        size={16}
        className="h-9 w-9 shrink-0"
      />
      <div className="flex shrink-0 items-center gap-0.5 rounded-full border border-line px-0.5">
        <button
          type="button"
          aria-label="Decrease text size"
          onClick={() => changeFontSize(-1)}
          disabled={fontSize === FONT_SIZES[0]}
          className="pressable flex h-8 w-7 items-center justify-center rounded-full text-[11px] font-bold text-ink disabled:opacity-40"
        >
          A-
        </button>
        <span className="w-4 text-center text-[9px] tabular-nums text-muted">{fontSize}</span>
        <button
          type="button"
          aria-label="Increase text size"
          onClick={() => changeFontSize(1)}
          disabled={fontSize === FONT_SIZES[FONT_SIZES.length - 1]}
          className="pressable flex h-8 w-7 items-center justify-center rounded-full text-[11px] font-bold text-ink disabled:opacity-40"
        >
          A+
        </button>
      </div>
    </div>
  )

  if (!isValid) {
    return (
      <div className="absolute inset-0 z-50 flex flex-col bg-bg">
        {topBar}
        <div className="flex flex-1 items-center justify-center px-5">
          <div className="w-full max-w-[390px]">
            <EmptyState
              icon="bible"
              title="Chapter unavailable"
              text="Choose a valid book and chapter from the Bible list."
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

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-5">
        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
          {bookInfo.testament || 'Scripture'}
        </div>
        <h2 className="mt-1 font-serif text-2xl font-bold leading-tight text-ink">
          {chapter.title || chapter.reference}
        </h2>
        <p className="mt-1 text-[11px] text-muted">{chapter.reference}</p>

        {!chapter.fullText ? (
          <div className="mt-5">
            <p className="font-serif leading-[1.85] text-ink" style={{ fontSize: `${fontSize}px` }}>
              {chapter.summary}
            </p>
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-soft p-3">
              <Icon name="info" size={14} className="mt-0.5 shrink-0 text-muted" />
              <p className="text-[11px] leading-relaxed text-muted">
                This chapter includes a contextual outline with selected KJV verses.
              </p>
            </div>
          </div>
        ) : null}

        <div className="mt-5">
          <p className="font-serif leading-[1.9] text-ink" style={{ fontSize: `${fontSize}px` }}>
            {verses.map((verse) => {
              const selected = featuredVerse?.reference === verse.reference
              const marked = highlights.includes(verse.reference)
              return (
                <React.Fragment key={verse.reference}>
                  <button
                    type="button"
                    onClick={() => setSelectedReference(verse.reference)}
                    aria-label={`${verse.reference}. Tap for bookmark and note actions`}
                    className={`pressable mr-1.5 inline text-left leading-[1.9] ${selected ? 'rounded bg-soft' : ''} ${marked ? 'verse-highlight' : ''} text-ink`}
                    style={{ fontSize: `${fontSize}px` }}
                  >
                    <span className="mr-1 align-top font-sans text-[10px] font-bold tabular-nums text-muted">
                      {verseNumber(verse.reference)}
                    </span>
                    {verse.text}
                  </button>{' '}
                </React.Fragment>
              )
            })}
          </p>
          <p className="mt-4 text-[10px] text-muted">Tap a verse to bookmark, highlight, label, note, or share it.</p>
        </div>

        {!verses.length ? (
          <Card className="mt-5">
            <p className="text-[12px] leading-relaxed text-muted">
              No verse snippets are stored for this chapter yet. The outline above summarizes its place in the story of Scripture.
            </p>
          </Card>
        ) : null}

        {crossReferences.length || wordStudies.length ? (
          <Card className="mt-5">
            <div className="flex items-center gap-2">
              <Icon name="sparkles" size={15} className="text-accent" />
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Scholar notes · {featuredVerse?.reference}</p>
            </div>
            {crossReferences.map((group) => (
              <div key={group.label} className="mt-3 border-t border-line pt-3">
                <p className="text-[11px] font-bold text-ink">{group.label}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {group.verses.map((item) => (
                    <button
                      key={item.reference}
                      type="button"
                      onClick={() => openOverlay({ type: 'share', reference: item.reference, text: item.text })}
                      className="pressable rounded-full border border-line px-2.5 py-1 text-left text-[10px] text-muted"
                    >
                      <span className="font-semibold text-accent">{item.reference}</span> · {item.text.slice(0, 48)}…
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {wordStudies.map((entry) => (
              <div key={`${entry.word}-${entry.strongs}`} className="mt-3 border-t border-line pt-3">
                <p className="text-[13px] font-bold text-ink" lang={entry.language === 'Hebrew' ? 'he' : 'el'}>{entry.word}</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                  {entry.language} · {entry.transliteration} · {entry.strongs}
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{entry.meaning}</p>
              </div>
            ))}
          </Card>
        ) : null}
      </div>

      <div className="shrink-0 border-t border-line bg-bg px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:pb-5">
        {featuredVerse ? (
          <div className="mb-2 rounded-xl border border-line bg-soft px-2 py-1.5">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                {featuredVerse.reference}
              </span>
              <button
                type="button"
                onClick={() => { haptic(); cycleLabel() }}
                className={`pressable shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] ${featuredLabel ? 'border-accent bg-accent text-accent-ink' : 'border-line text-muted'}`}
              >
                {featuredLabel || '+ Label'}
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => { haptic(); toggleBookmark(featuredVerse.reference) }}
                aria-label={featuredBookmarked ? `Remove bookmark ${featuredVerse.reference}` : `Bookmark ${featuredVerse.reference}`}
                className={`pressable inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full border text-[10px] font-semibold ${featuredBookmarked ? 'border-accent text-accent' : 'border-line text-ink'}`}
              >
                <Icon name={featuredBookmarked ? 'bookmarkFilled' : 'bookmark'} size={12} /> Bookmark
              </button>
              <button
                type="button"
                onClick={() => { haptic(); toggleHighlight(featuredVerse.reference) }}
                aria-label={featuredHighlighted ? 'Remove highlight' : 'Highlight verse'}
                className={`pressable inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full border text-[10px] font-semibold ${featuredHighlighted ? 'border-accent text-accent' : 'border-line text-ink'}`}
              >
                <Icon name="sparkles" size={12} /> Highlight
              </button>
              <button
                type="button"
                onClick={() => { haptic(); openOverlay({ type: 'note', reference: featuredVerse.reference, title: featuredVerse.reference }) }}
                className="pressable inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full border border-line text-[10px] font-semibold text-ink"
              >
                <Icon name="note" size={12} /> Note
              </button>
              <button
                type="button"
                onClick={() => { haptic(); shareVerse(featuredVerse) }}
                className="pressable inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full border border-line text-[10px] font-semibold text-ink"
              >
                <Icon name="share" size={12} /> Share
              </button>
            </div>
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <Btn
            variant="outline"
            size="sm"
            className="flex-1"
            disabled={!hasPrevious}
            onClick={() => openAdjacent(-1)}
          >
            <Icon name="chevronLeft" size={15} /> Previous
          </Btn>
          <Btn
            variant="outline"
            size="sm"
            className="flex-1"
            disabled={!hasNext}
            onClick={() => openAdjacent(1)}
          >
            Next <Icon name="chevronRight" size={15} />
          </Btn>
        </div>
      </div>
    </div>
  )
}
