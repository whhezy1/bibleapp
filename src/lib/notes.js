import { isNative, writeTextFile } from './native.js'

export function notesToMarkdown(notes) {
  const list = Array.isArray(notes) ? notes : []
  const pinned = list.filter((note) => note && note.pinned)
  const rest = list.filter((note) => note && !note.pinned)
  const render = (note) => [
    `## ${note.title || 'Untitled reflection'}`,
    '',
    note.reference ? `**Reference:** ${note.reference}` : '',
    Array.isArray(note.tags) && note.tags.length ? `**Tags:** ${note.tags.join(', ')}` : '',
    note.createdAt ? `*${new Date(note.createdAt).toLocaleDateString()}*` : '',
    '',
    note.body || '',
    '',
  ].filter((line, index, all) => line !== '' || (all[index - 1] !== '' && all[index + 1] !== '')).join('\n')

  return ['# Selah Notes', '', ...(pinned.length ? ['## Pinned', '', ...pinned.map(render)] : []), ...rest.map(render)].join('\n').trim()
}

export function downloadText(filename, content, mime = 'text/plain;charset=utf-8') {
  if (isNative) return writeTextFile(filename, content)
  try {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    return true
  } catch {
    return false
  }
}
