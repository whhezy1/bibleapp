import React, { useMemo, useState } from 'react'
import {
  Card,
  Chip,
  EmptyState,
  Icon,
  IconBtn,
  ProgressBar,
  Screen,
  SectionHeader,
  Segmented,
  Sheet,
} from '../components/ui.jsx'
import { books, getVerse, lexicon } from '../lib/data.js'
import { downloadText, notesToMarkdown } from '../lib/notes.js'
import { readStore, writeStore } from '../lib/storage.js'
import { useApp } from '../lib/store.jsx'

const FONT_KEY = 'selah_font_size'
const FONT_SIZES = [15, 17, 19, 21]
const sortedBooks = [...books].sort((a, b) => String(b.name).length - String(a.name).length)

function readFontSize() {
  try {
    const value = Number(readStore(FONT_KEY))
    return FONT_SIZES.includes(value) ? value : 17
  } catch {
    return 17
  }
}

function parseReference(reference) {
  const text = String(reference || '').trim()
  if (!text) return null
  const lower = text.toLowerCase()
  const book = sortedBooks.find((item) => lower.startsWith(`${String(item.name).toLowerCase()} `))
  if (!book) return null
  const rest = text.slice(book.name.length).trim()
  const match = rest.match(/^(\d+)(?::(\d+))?/)
  if (!match) return null
  return { book, number: Number(match[1]), verse: match[2] ? Number(match[2]) : null }
}

function SearchField({ value, onChange, placeholder }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-line bg-bg px-3">
      <Icon name="search" size={16} className="shrink-0 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-11 w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange('')}
          className="pressable shrink-0 text-muted"
        >
          <Icon name="x" size={14} />
        </button>
      ) : null}
    </div>
  )
}

export default function BibleScreen({ openOverlay }) {
  const { state } = useApp()
  const [query, setQuery] = useState('')
  const [testament, setTestament] = useState('old')
  const [selectedBook, setSelectedBook] = useState(null)
  const [fontSize, setFontSize] = useState(readFontSize)
  const [showBookmarks, setShowBookmarks] = useState(false)
  const [showNotes, setShowNotes] = useState(false)
  const [bookmarkFilter, setBookmarkFilter] = useState('All')
  const [noteQuery, setNoteQuery] = useState('')
  const [noteTag, setNoteTag] = useState('')

  const bookmarks = Array.isArray(state?.bookmarks) ? state.bookmarks : []
  const notes = Array.isArray(state?.notes) ? state.notes : []
  const labels = state?.bookmarkLabels && typeof state.bookmarkLabels === 'object' ? state.bookmarkLabels : {}
  const noteTags = Array.from(new Set(notes.flatMap((note) => (Array.isArray(note.tags) ? note.tags : [])))).filter(Boolean)
  const visibleBookmarks = bookmarkFilter === 'All'
    ? bookmarks
    : bookmarkFilter === 'Unlabeled'
      ? bookmarks.filter((reference) => !labels[reference])
      : bookmarks.filter((reference) => labels[reference] === bookmarkFilter)
  const visibleNotes = notes
    .filter((note) => !noteTag || (Array.isArray(note.tags) && note.tags.includes(noteTag)))
    .filter((note) => {
      const needle = noteQuery.trim().toLowerCase()
      if (!needle) return true
      return [note.title, note.reference, note.body, ...(Array.isArray(note.tags) ? note.tags : [])]
        .some((field) => String(field || '').toLowerCase().includes(needle))
    })
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))

  const bookmarksByBook = useMemo(() => {
    const map = new Map()
    bookmarks.forEach((reference) => {
      const parsed = parseReference(reference)
      if (!parsed) return
      const chapters = map.get(parsed.book.name) || new Set()
      chapters.add(parsed.number)
      map.set(parsed.book.name, chapters)
    })
    return map
  }, [bookmarks])

  const parsedQuery = parseReference(query)
  const needle = query.trim().toLowerCase()

  const visibleBooks = books.filter((book) => {
    const inTestament = testament === 'old'
      ? book.testament === 'Old Testament'
      : book.testament === 'New Testament'
    if (!inTestament) return false
    if (parsedQuery) return book.name === parsedQuery.book.name
    if (!needle) return true
    return [book.name, book.abbreviation].some((field) => String(field || '').toLowerCase().includes(needle))
  })

  const changeFontSize = (delta) => {
    const index = FONT_SIZES.indexOf(fontSize)
    const next = FONT_SIZES[Math.min(FONT_SIZES.length - 1, Math.max(0, (index < 0 ? 1 : index) + delta))]
    setFontSize(next)
    try {
      writeStore(FONT_KEY, String(next))
    } catch {
      // Storage may be unavailable; the in-memory size still updates.
    }
  }

  const openChapter = (name, number) => {
    const chapter = Number(number)
    const book = books.find((item) => item.name === name || item.abbreviation === name)
    if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters) return
    setSelectedBook(null)
    openOverlay({ type: 'chapter', book: book.name, number: chapter })
  }

  const chapterNumbers = selectedBook
    ? Array.from({ length: Math.max(0, Number(selectedBook.chapters) || 0) }, (_, index) => index + 1)
    : []

  return (
    <Screen eyebrow="Scripture" title="Bible">
      <SearchField value={query} onChange={setQuery} placeholder="Find a book or “John 3”" />
      <button
        type="button"
        onClick={() => openOverlay({ type: 'search' })}
        className="pressable mt-2 flex w-full items-center gap-2 rounded-xl border border-line bg-soft px-3 py-2.5 text-left"
      >
        <Icon name="search" size={16} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 text-[12px] font-semibold text-ink">Search all verses</span>
        <span className="text-[10px] font-semibold text-muted">Full text</span>
        <Icon name="chevronRight" size={14} className="shrink-0 text-muted" />
      </button>

      <div className="mt-3">
        <Segmented
          value={testament}
          onChange={(value) => { setTestament(value); setSelectedBook(null) }}
          options={[
            { value: 'old', label: 'Old Testament' },
            { value: 'new', label: 'New Testament' },
          ]}
        />
      </div>

      {parsedQuery && parsedQuery.number <= parsedQuery.book.chapters ? (
        <button
          type="button"
          onClick={() => openChapter(parsedQuery.book.name, parsedQuery.number)}
          className="pressable mt-3 block w-full text-left"
        >
          <Card className="flex items-center gap-3">
            <Icon name="arrowRight" size={17} className="shrink-0 text-muted" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">
                Open {parsedQuery.book.name} {parsedQuery.number}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                {parsedQuery.verse ? `Verse ${parsedQuery.verse} · ` : ''}Jump straight to this chapter
              </p>
            </div>
          </Card>
        </button>
      ) : null}

      <div className="mt-5 grid gap-3">
        <Card>
          <button
            type="button"
            onClick={() => setShowBookmarks((value) => !value)}
            className="pressable flex w-full items-center gap-3 text-left"
          >
            <Icon name="bookmark" size={17} className="shrink-0 text-muted" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink">Bookmarks</p>
              <p className="text-[11px] text-muted">{bookmarks.length} saved {bookmarks.length === 1 ? 'verse' : 'verses'}</p>
            </div>
            <Icon name={showBookmarks ? 'chevronDown' : 'chevronRight'} size={15} className="text-muted" />
          </button>
          {showBookmarks ? (
            <div className="mt-3 border-t border-line pt-3">
              <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
                {['All', 'Favorites', 'Study', 'Memorize', 'Unlabeled'].map((filter) => (
                  <Chip key={filter} active={bookmarkFilter === filter} onClick={() => setBookmarkFilter(filter)}>
                    {filter}
                  </Chip>
                ))}
              </div>
              <div className="mt-1 space-y-2">
                {visibleBookmarks.length ? visibleBookmarks.slice(-12).reverse().map((reference, index) => {
                  const parsed = parseReference(reference)
                  const verse = getVerse(reference)
                  return (
                    <button
                      key={`${reference}-${index}`}
                      type="button"
                      onClick={() => parsed && openChapter(parsed.book.name, parsed.number)}
                      className="pressable block w-full rounded-xl border border-line bg-bg px-3 py-2 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold text-ink">{reference}</p>
                        {labels[reference] ? (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-accent-ink">
                            {labels[reference]}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 line-clamp-1 font-serif text-[12px] text-muted">{verse?.text || 'Open this chapter'}</p>
                    </button>
                  )
                }) : (
                  <p className="py-2 text-center text-[11px] text-muted">No bookmarks in this collection yet.</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => openOverlay({ type: 'memory' })}
                className="pressable mt-3 flex w-full items-center gap-2 rounded-xl border border-line bg-soft px-3 py-2 text-left"
              >
                <Icon name="sparkles" size={15} className="shrink-0 text-accent" />
                <span className="min-w-0 flex-1 text-[11px] font-semibold text-ink">Practice memory verses</span>
                <Icon name="chevronRight" size={14} className="shrink-0 text-muted" />
              </button>
            </div>
          ) : null}
        </Card>

        <Card>
          <button
            type="button"
            onClick={() => setShowNotes((value) => !value)}
            className="pressable flex w-full items-center gap-3 text-left"
          >
            <Icon name="note" size={17} className="shrink-0 text-muted" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink">Notes</p>
              <p className="text-[11px] text-muted">{notes.length} {notes.length === 1 ? 'reflection' : 'reflections'}</p>
            </div>
            <Icon name={showNotes ? 'chevronDown' : 'chevronRight'} size={15} className="text-muted" />
          </button>
          {showNotes ? (
            <div className="mt-3 border-t border-line pt-3">
              <SearchField value={noteQuery} onChange={setNoteQuery} placeholder="Search notes" />
              {noteTags.length ? (
                <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
                  <Chip active={!noteTag} onClick={() => setNoteTag('')}>All tags</Chip>
                  {noteTags.map((tag) => (
                    <Chip key={tag} active={noteTag === tag} onClick={() => setNoteTag(noteTag === tag ? '' : tag)}>{tag}</Chip>
                  ))}
                </div>
              ) : null}
              <div className="mt-2 space-y-2">
                {visibleNotes.length ? visibleNotes.slice(0, 12).map((note) => (
                  <button
                    key={note.id || `${note.title}-${note.createdAt}`}
                    type="button"
                    onClick={() => openOverlay({
                      type: 'note',
                      id: note.id,
                      reference: note.reference || '',
                      title: note.title || 'Untitled reflection',
                      body: note.body || '',
                      tags: Array.isArray(note.tags) ? note.tags : [],
                      pinned: Boolean(note.pinned),
                    })}
                    className="pressable block w-full rounded-xl border border-line bg-bg px-3 py-2 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink">{note.title || 'Untitled reflection'}</p>
                      {note.pinned ? <Icon name="bookmarkFilled" size={12} className="shrink-0 text-accent" /> : null}
                    </div>
                    <p className="mt-0.5 text-[10px] text-muted">{note.reference || 'Personal note'}</p>
                    {Array.isArray(note.tags) && note.tags.length ? (
                      <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-accent">{note.tags.join(' · ')}</p>
                    ) : null}
                  </button>
                )) : (
                  <p className="py-2 text-center text-[11px] text-muted">No notes match this filter.</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => downloadText('selah-notes.md', notesToMarkdown(notes), 'text/markdown;charset=utf-8')}
                className="pressable mt-3 flex w-full items-center gap-2 rounded-xl border border-line bg-soft px-3 py-2 text-left"
              >
                <Icon name="download" size={15} className="shrink-0 text-accent" />
                <span className="min-w-0 flex-1 text-[11px] font-semibold text-ink">Export notes as Markdown</span>
                <Icon name="chevronRight" size={14} className="shrink-0 text-muted" />
              </button>
            </div>
          ) : null}
        </Card>
      </div>

      <div className="mt-7">
        <SectionHeader title="Books" subtitle={`${visibleBooks.length} books shown`} icon="bible" />
        {visibleBooks.length ? (
          <div className="space-y-2">
            {visibleBooks.map((book) => {
              const count = bookmarksByBook.get(book.name)?.size || 0
              const progress = Math.min(100, (count / Math.max(1, book.chapters)) * 100)
              return (
                <button
                  key={book.name}
                  type="button"
                  onClick={() => setSelectedBook(book)}
                  className="pressable flex w-full items-center gap-3 rounded-xl border border-line bg-bg px-3 py-2.5 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="truncate text-[13px] font-semibold text-ink">{book.name}</span>
                      <span className="text-[10px] text-muted">{book.abbreviation}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <ProgressBar value={progress} className="max-w-[110px]" />
                      <span className="text-[10px] tabular-nums text-muted">
                        {book.testament}{count ? ` · ${count} bookmarked` : ''}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] tabular-nums text-muted">{book.chapters} ch</span>
                  <Icon name="chevronRight" size={15} className="shrink-0 text-muted" />
                </button>
              )
            })}
          </div>
        ) : (
          <EmptyState icon="search" title="No books found" text="Try a book name, abbreviation, or a reference like John 3." />
        )}
      </div>

      <div className="mt-7">
        <SectionHeader title="Word study" subtitle="Original words behind the English" icon="sparkles" />
        <div className="space-y-2">
          {lexicon.map((entry) => {
            const parsed = parseReference(entry.verseRef)
            return (
              <Card key={`${entry.strongs}-${entry.word}`} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-serif text-[16px] font-bold text-ink" lang={entry.language === 'Hebrew' ? 'he' : 'el'}>{entry.word}</p>
                    <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-accent">
                      {entry.language} · {entry.transliteration} · {entry.strongs}
                    </p>
                  </div>
                  {parsed ? (
                    <button
                      type="button"
                      aria-label={`Open ${entry.verseRef}`}
                      onClick={() => openChapter(parsed.book.name, parsed.number)}
                      className="pressable shrink-0 rounded-full border border-line p-2 text-muted"
                    >
                      <Icon name="arrowRight" size={13} />
                    </button>
                  ) : null}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">{entry.meaning}</p>
                <p className="mt-1 text-[10px] font-semibold text-ink">{entry.verseRef}</p>
              </Card>
            )
          })}
        </div>
      </div>

      <div className="mt-7 border-t border-line pt-6">
        <SectionHeader title="Reading size" subtitle="Used across stories and chapters" icon="settings" />
        <Card className="flex items-center justify-between gap-3">
          <span className="text-[12px] text-muted">Text size</span>
          <div className="flex items-center gap-2">
            <IconBtn
              name="minus"
              label="Decrease text size"
              onClick={() => changeFontSize(-1)}
              disabled={fontSize === FONT_SIZES[0]}
              className="h-8 w-8"
              size={14}
            />
            <span className="w-14 text-center text-[11px] font-semibold tabular-nums text-ink">{fontSize} px</span>
            <IconBtn
              name="plus"
              label="Increase text size"
              onClick={() => changeFontSize(1)}
              disabled={fontSize === FONT_SIZES[FONT_SIZES.length - 1]}
              className="h-8 w-8"
              size={14}
            />
          </div>
        </Card>
      </div>

      <Sheet
        open={Boolean(selectedBook)}
        onClose={() => setSelectedBook(null)}
        title={selectedBook?.name || ''}
        eyebrow={selectedBook ? `${selectedBook.testament} · ${selectedBook.chapters} chapters` : ''}
      >
        <div className="grid grid-cols-6 gap-2">
          {chapterNumbers.map((number) => (
            <button
              key={number}
              type="button"
              onClick={() => openChapter(selectedBook.name, number)}
              className="pressable flex h-10 items-center justify-center rounded-lg border border-line bg-bg text-[12px] font-semibold tabular-nums text-ink"
              aria-label={`${selectedBook.name} ${number}`}
            >
              {number}
            </button>
          ))}
        </div>
      </Sheet>
    </Screen>
  )
}
