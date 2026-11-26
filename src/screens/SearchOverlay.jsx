import React, { useEffect, useMemo, useState } from 'react'
import { Icon, IconBtn, Segmented } from '../components/ui.jsx'
import { parseReference, readRecentSearches, saveRecentSearch, clearRecentSearches, highlightParts, searchVerses } from '../lib/search.js'

export default function SearchOverlay({ onClose, openOverlay }) {
  const [query, setQuery] = useState('')
  const [testament, setTestament] = useState('all')
  const [recent, setRecent] = useState(readRecentSearches)

  useEffect(() => {
    const handler = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const results = useMemo(() => searchVerses(query, { testament, limit: 60 }), [query, testament])
  const reference = parseReference(query)

  const commit = (value) => {
    setQuery(value)
    setRecent(saveRecentSearch(value))
  }

  const openResult = (item) => {
    const parsed = parseReference(item.reference)
    if (!parsed) return
    openOverlay({ type: 'chapter', book: parsed.book.name, number: parsed.number, verse: parsed.verse })
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label="Search Scripture">
      <div className="shrink-0 border-b border-line px-3 py-2.5">
        <div className="flex items-center gap-2">
          <IconBtn name="back" label="Close search" onClick={onClose} size={17} className="h-9 w-9 shrink-0" />
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-bg px-3 focus-within:border-accent">
            <Icon name="search" size={16} className="shrink-0 text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && query.trim().length > 1) commit(query)
              }}
              placeholder="Search verses or John 3:16"
              className="h-10 w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
            {query ? (
              <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="pressable shrink-0 text-muted">
                <Icon name="x" size={14} />
              </button>
            ) : null}
          </div>
        </div>
        <div className="mt-2.5">
          <Segmented
            value={testament}
            onChange={setTestament}
            options={[
              { value: 'all', label: 'All' },
              { value: 'old', label: 'Old Testament' },
              { value: 'new', label: 'New Testament' },
            ]}
          />
        </div>
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-4">
        {query.trim().length < 2 ? (
          <>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Recent searches</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {recent.length ? recent.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => commit(item)}
                  className="pressable rounded-full border border-line px-3 py-1.5 text-[11px] font-semibold text-ink"
                >
                  {item}
                </button>
              )) : <p className="text-[12px] text-muted">Try “shepherd”, “courage”, or a reference.</p>}
            </div>
            {recent.length ? (
              <button type="button" onClick={() => setRecent(clearRecentSearches())} className="mt-3 text-[10px] font-semibold text-accent underline underline-offset-4">
                Clear recent
              </button>
            ) : null}
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
                {results.length} {results.length === 1 ? 'result' : 'results'}
              </p>
              <button type="button" onClick={() => commit(query)} className="pressable text-[10px] font-semibold text-accent underline underline-offset-4">
                Save search
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {results.map((item) => (
                <button
                  key={item.reference}
                  type="button"
                  onClick={() => openResult(item)}
                  className="pressable block w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-left"
                >
                  <p className="text-[11px] font-bold text-accent">{item.reference}</p>
                  <p className="mt-1 font-serif text-[13px] leading-relaxed text-ink">
                    {highlightParts(item.snippet, query).map((part, index) => (
                      <span key={index} className={part.match ? 'verse-highlight' : ''}>{part.text}</span>
                    ))}
                  </p>
                </button>
              ))}
              {!results.length && !reference ? (
                <p className="py-8 text-center text-[12px] leading-relaxed text-muted">
                  No verses matched. Try a shorter phrase or a different spelling.
                </p>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
