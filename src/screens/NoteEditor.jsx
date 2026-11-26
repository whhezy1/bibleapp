import React, { useState } from 'react'
import { useApp } from '../lib/store.jsx'
import { Btn, Icon, Sheet } from '../components/ui.jsx'

const inputClass = 'w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:border-accent'

export default function NoteEditor({ initial, onClose }) {
  const { addNote, updateNote, deleteNote } = useApp()
  const source = initial && typeof initial === 'object' ? initial : {}
  const [reference, setReference] = useState(String(source.reference || ''))
  const [title, setTitle] = useState(String(source.title || ''))
  const [body, setBody] = useState(String(source.body || ''))
  const [tags, setTags] = useState((Array.isArray(source.tags) ? source.tags : []).join(', '))
  const [pinned, setPinned] = useState(Boolean(source.pinned))

  const editing = Boolean(source.id)
  const canSave = body.trim().length > 0

  const save = () => {
    if (!canSave) return
    const patch = {
      reference: reference.trim(),
      title: title.trim() || 'Untitled reflection',
      body: body.trim(),
      tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 6),
      pinned,
    }
    if (editing) updateNote(source.id, patch)
    else addNote(patch)
    onClose?.()
  }

  const remove = () => {
    deleteNote(source.id)
    onClose?.()
  }

  return (
    <Sheet
      open
      onClose={onClose}
      eyebrow="Prayer & Study"
      title={editing ? 'Edit note' : 'New note'}
      footer={
        <div className="flex items-center gap-2">
          <Btn className="flex-1" disabled={!canSave} onClick={save}>Save note</Btn>
          {editing ? (
            <Btn variant="ghost" icon="x" onClick={remove}>Delete</Btn>
          ) : null}
        </div>
      }
    >
      <div className="space-y-4">
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Reference</span>
          <input
            className={`${inputClass} mt-2`}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="e.g. Psalm 23:1"
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Title</span>
          <input
            className={`${inputClass} mt-2`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What did you notice?"
          />
        </label>
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-soft px-3 py-2.5">
          <div>
            <p className="text-[12px] font-semibold text-ink">Pin this note</p>
            <p className="text-[10px] text-muted">Keep it first in your notes list</p>
          </div>
          <button
            type="button"
            onClick={() => setPinned((value) => !value)}
            aria-label={pinned ? 'Unpin note' : 'Pin note'}
            className={`pressable flex h-8 w-8 items-center justify-center rounded-full border ${pinned ? 'border-accent bg-accent text-accent-ink' : 'border-line text-muted'}`}
          >
            <Icon name="bookmarkFilled" size={14} />
          </button>
        </div>
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Tags</span>
          <input
            className={`${inputClass} mt-2`}
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="prayer, study, family"
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Your reflection</span>
          <textarea
            className={`${inputClass} mt-2 min-h-[180px] resize-y font-serif leading-relaxed`}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Write your prayer, question, or response…"
          />
        </label>
        {!canSave ? <p className="text-[11px] text-muted">Add a reflection before saving.</p> : null}
      </div>
    </Sheet>
  )
}
