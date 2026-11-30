import { readFile } from 'node:fs/promises'

const source = new URL('../src/data/bible.json', import.meta.url)
const bible = JSON.parse(await readFile(source, 'utf8'))
const errors = []

if (!Array.isArray(bible.books) || bible.books.length !== 66) {
  errors.push(`Expected 66 books, found ${Array.isArray(bible.books) ? bible.books.length : 0}`)
}

const chapters = bible.chapters && typeof bible.chapters === 'object' ? bible.chapters : {}
const verseIndex = bible.verseIndex && typeof bible.verseIndex === 'object' ? bible.verseIndex : {}
const chapterRefs = new Set()
let expectedChapters = 0
let totalVerses = 0

for (const book of bible.books || []) {
  const count = Number(book?.chapters)
  if (!Number.isInteger(count) || count < 1) {
    errors.push(`Invalid chapter count for ${book?.name || 'unknown book'}`)
    continue
  }
  expectedChapters += count

  for (let number = 1; number <= count; number += 1) {
    const reference = `${book.name} ${number}`
    chapterRefs.add(reference)
    const chapter = chapters[reference]

    if (!chapter) {
      errors.push(`Missing chapter: ${reference}`)
      continue
    }
    if (chapter.fullText !== true) {
      errors.push(`Chapter is not marked complete: ${reference}`)
    }
    if (!Array.isArray(chapter.verses) || chapter.verses.length === 0) {
      errors.push(`Chapter has no verses: ${reference}`)
      continue
    }

    for (const verse of chapter.verses) {
      if (!verse?.reference || !verse?.text) {
        errors.push(`Invalid verse in ${reference}`)
        continue
      }
      totalVerses += 1
      if (verseIndex[verse.reference] !== verse.text) {
        errors.push(`Verse index mismatch: ${verse.reference}`)
      }
    }
  }
}

const extraChapters = Object.keys(chapters).filter((reference) => !chapterRefs.has(reference))
if (extraChapters.length) {
  errors.push(`Unexpected chapter keys: ${extraChapters.slice(0, 5).join(', ')}`)
}
if (Object.keys(chapters).length !== expectedChapters) {
  errors.push(`Expected ${expectedChapters} chapters, found ${Object.keys(chapters).length}`)
}
if (totalVerses !== 31102) {
  errors.push(`Expected 31102 KJV verses, found ${totalVerses}`)
}
if (Object.keys(verseIndex).length !== totalVerses) {
  errors.push(`Expected ${totalVerses} indexed verses, found ${Object.keys(verseIndex).length}`)
}
if (verseIndex['Genesis 1:1'] !== 'In the beginning God created the heaven and the earth.') {
  errors.push('Genesis 1:1 is missing or incorrect')
}
if (!verseIndex['Revelation 22:21']) {
  errors.push('Revelation 22:21 is missing')
}

if (errors.length) {
  console.error(`Bible data verification failed with ${errors.length} issue(s):`)
  console.error(errors.slice(0, 20).join('\n'))
  process.exit(1)
}

console.log(`Bible data OK: ${bible.books.length} books, ${expectedChapters} chapters, ${totalVerses} verses.`)
