import React, { useMemo, useState } from 'react'
import {
  Card,
  Chip,
  EmptyState,
  Icon,
  Screen,
  SectionHeader,
  Segmented,
} from '../components/ui.jsx'
import { books, getHero, newTestament, oldTestament, storyEras, stories, totalChapters } from '../lib/data.js'
import { useApp } from '../lib/store.jsx'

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

export default function StoriesScreen({ openOverlay }) {
  const { state } = useApp()
  const [query, setQuery] = useState('')
  const [era, setEra] = useState('All')
  const [testament, setTestament] = useState('old')
  const [bookQuery, setBookQuery] = useState('')
  const [selectedBook, setSelectedBook] = useState(null)

  const completed = Array.isArray(state?.completedStories) ? state.completedStories : []

  const filteredStories = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return stories.filter((story) => {
      const inEra = era === 'All' || story.era === era
      if (!inEra) return false
      if (!needle) return true
      return [story.title, story.reference, story.era]
        .some((field) => String(field || '').toLowerCase().includes(needle))
    })
  }, [query, era])

  const testamentBooks = testament === 'old' ? oldTestament : newTestament
  const filteredBooks = useMemo(() => {
    const needle = bookQuery.trim().toLowerCase()
    if (!needle) return testamentBooks
    return testamentBooks.filter((book) =>
      [book.name, book.abbreviation].some((field) => String(field || '').toLowerCase().includes(needle)),
    )
  }, [bookQuery, testamentBooks])

  const chapterNumbers = selectedBook
    ? Array.from({ length: Math.max(0, Number(selectedBook.chapters) || 0) }, (_, index) => index + 1)
    : []

  return (
    <Screen
      eyebrow="Narrative"
      title="Stories"
      action={
        <span className="shrink-0 rounded-full border border-line px-3 py-1.5 text-[11px] font-semibold tabular-nums text-muted">
          {completed.length}/{stories.length} read
        </span>
      }
    >
      <SearchField value={query} onChange={setQuery} placeholder="Search title, reference, or era" />

      <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={era === 'All'} onClick={() => setEra('All')}>All</Chip>
        {storyEras.map((item) => (
          <Chip key={item} active={era === item} onClick={() => setEra(item)}>{item}</Chip>
        ))}
      </div>

      <div className="mt-5">
        <SectionHeader title="The Story" subtitle={`${filteredStories.length} ${filteredStories.length === 1 ? 'story' : 'stories'}`} icon="stories" />
        {filteredStories.length ? (
          <div className="space-y-3">
            {filteredStories.map((story) => {
              const isDone = completed.includes(story.id)
              const hero = getHero(story.heroId)
              const teaser = Array.isArray(story.paragraphs) ? story.paragraphs[0] || '' : ''
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => openOverlay({ type: 'story', storyId: story.id })}
                  className="pressable block w-full text-left"
                >
                  <Card>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                            {story.era || 'Story'}
                          </span>
                          {isDone ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-ink">
                              <Icon name="check" size={11} /> Read
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-2 text-[15px] font-bold leading-snug tracking-tight text-ink">{story.title}</h3>
                      </div>
                      <Icon name="chevronRight" size={16} className="mt-1 shrink-0 text-muted" />
                    </div>

                    <p className="mt-2 line-clamp-2 font-serif text-[13px] leading-relaxed text-muted">{teaser}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1"><Icon name="bible" size={12} /> {story.reference || 'Scripture'}</span>
                      <span className="inline-flex items-center gap-1"><Icon name="clock" size={12} /> {Number(story.readMinutes) || 5} min read</span>
                      {hero ? (
                        <span className="inline-flex items-center gap-1"><Icon name="hero" size={12} /> {hero.name}</span>
                      ) : null}
                    </div>
                  </Card>
                </button>
              )
            })}
          </div>
        ) : (
          <EmptyState icon="search" title="No stories found" text="Try a different search or era filter." />
        )}
      </div>

      <div className="mt-7 border-t border-line pt-6">
        <SectionHeader
          title="Narrative Bible"
          subtitle={`${books.length} books · ${totalChapters.toLocaleString()} chapters`}
          icon="bible"
        />
        <Segmented
          value={testament}
          onChange={(value) => { setTestament(value); setSelectedBook(null) }}
          options={[
            { value: 'old', label: 'Old Testament' },
            { value: 'new', label: 'New Testament' },
          ]}
        />

        <div className="mt-3">
          <SearchField value={bookQuery} onChange={setBookQuery} placeholder="Find a book" />
        </div>

        <div className="mt-3">
          {selectedBook ? (
            <Card>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Chapters</p>
                  <h3 className="mt-1 truncate font-serif text-lg font-bold text-ink">{selectedBook.name}</h3>
                  <p className="mt-0.5 text-[11px] text-muted">{selectedBook.chapters} chapters</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBook(null)}
                  className="pressable shrink-0 rounded-full border border-line px-3 py-1.5 text-[11px] font-semibold text-ink"
                >
                  Change
                </button>
              </div>
              <div className="mt-4 grid grid-cols-6 gap-1.5">
                {chapterNumbers.map((number) => (
                  <button
                    key={number}
                    type="button"
                    onClick={() => openOverlay({ type: 'chapter', book: selectedBook.name, number })}
                    className="pressable flex h-9 items-center justify-center rounded-lg border border-line bg-bg text-[11px] font-semibold tabular-nums text-ink"
                    aria-label={`${selectedBook.name} ${number}`}
                  >
                    {number}
                  </button>
                ))}
              </div>
            </Card>
          ) : filteredBooks.length ? (
            <>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                {testament === 'old' ? 'Old Testament' : 'New Testament'} · {filteredBooks.length} books
              </p>
              <div className="grid grid-cols-2 gap-2">
                {filteredBooks.map((book) => (
                  <button
                    key={book.name}
                    type="button"
                    onClick={() => setSelectedBook(book)}
                    className="pressable flex items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3 py-2.5 text-left"
                  >
                    <span className="min-w-0 truncate text-[13px] font-semibold text-ink">{book.name}</span>
                    <span className="shrink-0 text-[10px] tabular-nums text-muted">{book.chapters} ch</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <EmptyState icon="search" title="No books found" text="Try another book name or abbreviation." />
          )}
        </div>
      </div>
    </Screen>
  )
}
