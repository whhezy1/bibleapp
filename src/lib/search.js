import { books, verseIndex } from './data.js'
import { readStore, removeStore, writeStore } from './storage.js'

const RECENT_KEY = 'selah_recent_searches'
const sortedBooks = [...books].sort((a, b) => String(b.name).length - String(a.name).length)
const entries = Object.entries(verseIndex)
  .filter(([reference, text]) => reference && typeof text === 'string' && text.trim())
  .map(([reference, text]) => ({ reference, text: String(text).replace(/\s+/g, ' ').trim() }))

export function parseReference(value) {
  const text = String(value || '').trim().replace(/^Psalm\b/i, 'Psalms')
  if (!text) return null
  const lower = text.toLowerCase()
  const book = sortedBooks.find((item) => lower.startsWith(`${String(item.name).toLowerCase()} `))
  if (!book) return null
  const match = text.slice(book.name.length).trim().match(/^(\d+)(?::(\d+))?/)
  if (!match) return null
  return { book, number: Number(match[1]), verse: match[2] ? Number(match[2]) : null }
}

export function readRecentSearches() {
  try {
    const parsed = JSON.parse(readStore(RECENT_KEY) || '[]')
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string').slice(0, 6) : []
  } catch {
    return []
  }
}

export function saveRecentSearch(value) {
  const clean = String(value || '').trim()
  if (clean.length < 2) return readRecentSearches()
  const next = [clean, ...readRecentSearches().filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6)
  writeStore(RECENT_KEY, JSON.stringify(next))
  return next
}

export function clearRecentSearches() {
  removeStore(RECENT_KEY)
  return []
}

function snippetFor(text, terms) {
  const lower = text.toLowerCase()
  let index = -1
  for (const term of terms) {
    const found = lower.indexOf(term)
    if (found >= 0 && (index < 0 || found < index)) index = found
  }
  if (index < 0) return text.slice(0, 110)
  const start = Math.max(0, index - 36)
  const end = Math.min(text.length, index + 96)
  return `${start ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
}

export function searchVerses(query, { limit = 40, testament = 'all' } = {}) {
  const clean = String(query || '').trim().toLowerCase()
  if (clean.length < 2) return []

  const reference = parseReference(query)
  if (reference) {
    const prefix = `${reference.book.name} ${reference.number}:`
    return entries
      .filter((item) => item.reference.startsWith(prefix))
      .filter((item) => !reference.verse || item.reference === `${prefix}${reference.verse}`)
      .slice(0, limit)
      .map((item) => ({ ...item, snippet: item.text }))
  }

  const terms = clean.split(/\s+/).filter((term) => term.length > 1)
  if (!terms.length) return []

  const results = []
  for (const item of entries) {
    const lower = item.text.toLowerCase()
    if (!terms.every((term) => lower.includes(term))) continue
    const book = books.find((candidate) => item.reference.startsWith(`${candidate.name} `))
    if (testament === 'old' && book?.testament !== 'Old Testament') continue
    if (testament === 'new' && book?.testament !== 'New Testament') continue
    const phrase = lower.includes(clean) ? 100 : 0
    const earliest = Math.min(...terms.map((term) => lower.indexOf(term)))
    results.push({ ...item, snippet: snippetFor(item.text, terms), score: phrase - earliest - item.text.length / 100 })
    if (results.length >= 200) break
  }
  return results.sort((a, b) => b.score - a.score).slice(0, limit)
}

export function highlightParts(text, query) {
  const source = String(text || '')
  const clean = String(query || '').trim()
  if (clean.length < 2) return [{ text: source, match: false }]
  const reference = parseReference(clean)
  const terms = reference
    ? []
    : clean.toLowerCase().split(/\s+/).filter((term) => term.length > 1)
  if (!terms.length) return [{ text: source, match: false }]
  const pattern = new RegExp(`(${terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return source.split(pattern).filter(Boolean).map((part) => ({ text: part, match: terms.some((term) => term.toLowerCase() === part.toLowerCase()) }))
}
