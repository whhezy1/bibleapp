import bibleRaw from '../data/bible.json'
import storiesRaw from '../data/stories.json'
import heroesRaw from '../data/heroes.json'
import devotionsRaw from '../data/devotions.json'
import questionsRaw from '../data/questions.json'

export const books = Array.isArray(bibleRaw.books) ? bibleRaw.books : []
export const chapters = bibleRaw.chapters && typeof bibleRaw.chapters === 'object' ? bibleRaw.chapters : {}
export const verseIndex = bibleRaw.verseIndex && typeof bibleRaw.verseIndex === 'object' ? bibleRaw.verseIndex : {}
export const bookThemes = bibleRaw.themes && typeof bibleRaw.themes === 'object' ? bibleRaw.themes : {}

export const stories = Array.isArray(storiesRaw) ? storiesRaw : []
export const heroes = Array.isArray(heroesRaw) ? heroesRaw : []

export const plans = Array.isArray(devotionsRaw.plans) ? devotionsRaw.plans : []
export const topics = Array.isArray(devotionsRaw.topics) ? devotionsRaw.topics : []
export const lexicon = Array.isArray(devotionsRaw.lexicon) ? devotionsRaw.lexicon : []
export const memoryVerses = Array.isArray(devotionsRaw.memoryVerses) ? devotionsRaw.memoryVerses : []
export const dailyVerses = Array.isArray(devotionsRaw.dailyVerses) ? devotionsRaw.dailyVerses : []

export const worldNames = Array.isArray(questionsRaw.worldNames) ? questionsRaw.worldNames : []
export const campaignLevels = questionsRaw.levels && typeof questionsRaw.levels === 'object' ? questionsRaw.levels : {}
export const trivia = questionsRaw.trivia && typeof questionsRaw.trivia === 'object' ? questionsRaw.trivia : {}
export const questionBank = Array.isArray(questionsRaw.bank) ? questionsRaw.bank : []
export const whoSaidIt = Array.isArray(questionsRaw.whoSaidIt) ? questionsRaw.whoSaidIt : []
export const timeline = Array.isArray(questionsRaw.timeline) ? questionsRaw.timeline : []
export const scramble = Array.isArray(questionsRaw.scramble) ? questionsRaw.scramble : []
export const wordleWords = Array.isArray(questionsRaw.wordle) ? questionsRaw.wordle : []

export const totalChapters = books.reduce((sum, book) => sum + (Number(book.chapters) || 0), 0)
export const oldTestament = books.filter((book) => book.testament === 'Old Testament')
export const newTestament = books.filter((book) => book.testament === 'New Testament')

export const storyEras = Array.from(new Set(stories.map((story) => story.era).filter(Boolean)))

export function getStory(id) {
  return stories.find((story) => story.id === id) || null
}

export function getHero(id) {
  return heroes.find((hero) => hero.id === id) || null
}

export function getChapter(book, number) {
  const key = `${book} ${number}`
  const chapter = chapters[key]
  if (chapter) return chapter
  return {
    book,
    number,
    reference: key,
    title: key,
    summary: `${key} stands in the witness of Scripture, where God's purposes meet human obedience and failure.`,
    verses: [],
    fullText: false,
  }
}

export function getVerse(reference) {
  if (!reference) return null
  const direct = verseIndex[reference]
  if (direct) return { reference, text: direct }
  return null
}

export function getLevelQuestions(level) {
  const list = campaignLevels[String(level)]
  return Array.isArray(list) ? list : []
}

export function getTrivia(tier, count = 10) {
  const list = trivia[tier] || trivia.beginner || []
  return list.slice(0, count)
}

export function worldForLevel(level) {
  const safe = Math.min(150, Math.max(1, Number(level) || 1))
  return Math.floor((safe - 1) / 10) + 1
}

export function worldNameForLevel(level) {
  const world = worldForLevel(level)
  return worldNames[world - 1] || `World ${world}`
}

export function dayKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function dailyVerse(date = new Date()) {
  const list = dailyVerses.length ? dailyVerses : memoryVerses
  if (!list.length) return { reference: 'Genesis 1:1', text: 'In the beginning God created the heaven and the earth.' }
  const start = new Date(date.getFullYear(), 0, 0)
  const day = Math.floor((date - start) / 86400000)
  return list[day % list.length]
}

export function cleanText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim()
}
