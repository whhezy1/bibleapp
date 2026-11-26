import { getVerse, lexicon, memoryVerses, topics } from './data.js'

const intervals = [0, 1, 3, 7, 14]

export function normalizeReference(reference) {
  return String(reference || '').trim().replace(/^Psalm\b/i, 'Psalms')
}

export function wordStudiesFor(reference) {
  const target = normalizeReference(reference)
  if (!target) return []
  return lexicon.filter((entry) => normalizeReference(entry.verseRef) === target)
}

export function crossReferencesFor(reference) {
  const target = normalizeReference(reference)
  if (!target) return []
  return topics
    .filter((topic) => Array.isArray(topic.verseRefs) && topic.verseRefs.some((item) => normalizeReference(item) === target))
    .map((topic) => ({
      label: topic.label,
      verses: topic.verseRefs
        .filter((item) => normalizeReference(item) !== target)
        .slice(0, 4)
        .map((item) => ({ reference: item, text: getVerse(normalizeReference(item))?.text || '' }))
        .filter((item) => item.text),
    }))
}

export function memoryDeck({ bookmarks = [], labels = {}, progress = {} } = {}) {
  const fromBookmarks = bookmarks
    .filter((reference) => labels[reference] === 'Memorize')
    .map((reference) => ({ reference, text: getVerse(reference)?.text || '' }))
  const pool = [...fromBookmarks, ...memoryVerses]
  const seen = new Set()
  return pool.filter((item) => {
    const key = normalizeReference(item.reference)
    if (!key || !item.text || seen.has(key)) return false
    seen.add(key)
    return true
  }).map((item) => {
    const state = progress[item.reference] || progress[normalizeReference(item.reference)] || { box: 0, due: 0 }
    return { ...item, box: Math.min(4, Math.max(0, Number(state.box) || 0)), due: state.due || '' }
  })
}

export function memoryInterval(box) {
  return intervals[Math.min(4, Math.max(0, Number(box) || 0))]
}

export function currentSeason(date = new Date()) {
  const month = date.getMonth() + 1
  const day = date.getDate()
  if (month === 12 && day >= 1) return 'Advent'
  if (month === 1 && day <= 6) return 'Christmas'
  if (month === 2 || (month === 3 && day < 14)) return 'Lent'
  if ((month === 3 && day >= 22) || month === 4 || (month === 5 && day <= 5)) return 'Easter'
  return 'Ordinary Time'
}

export function activityLevel(entry) {
  if (!entry) return 0
  const score = (Number(entry.reads) || 0) + (Number(entry.quizzes) || 0) * 0.6 + (Number(entry.xp) || 0) / 60
  if (score <= 0) return 0
  if (score < 1) return 1
  if (score < 3) return 2
  if (score < 6) return 3
  return 4
}
