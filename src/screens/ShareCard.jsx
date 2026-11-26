import React, { useState } from 'react'
import { Btn, Icon, Modal, Segmented } from '../components/ui.jsx'
import { isNative, shareText as nativeShare } from '../lib/native.js'

async function copyText(value) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    // Fall back to the legacy copy path below.
  }
  try {
    const field = document.createElement('textarea')
    field.value = value
    field.setAttribute('readonly', '')
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.appendChild(field)
    field.select()
    const copied = typeof document.execCommand === 'function' ? document.execCommand('copy') : false
    field.remove()
    return Boolean(copied)
  } catch {
    return false
  }
}

export default function ShareCard({ reference, text, onClose }) {
  const [status, setStatus] = useState('')
  const [style, setStyle] = useState('classic')
  const [note, setNote] = useState('')
  const [showNote, setShowNote] = useState(false)

  const orange = style === 'orange'
  const shareText = [`"${text || ''}"`, `— ${reference || ''}`, note.trim() ? `\n${note.trim()}` : ''].join('\n').trim()

  const handleCopy = async () => {
    const copied = await copyText(shareText)
    setStatus(copied ? 'Copied to clipboard.' : 'Copy is unavailable here.')
  }

  const handleShare = async () => {
    if (isNative) {
      const shared = await nativeShare({ title: 'SELAH', text: shareText, dialogTitle: 'Share verse' })
      if (shared) {
        setStatus('Shared.')
        return
      }
      setStatus('Share cancelled — copied instead.')
      await handleCopy()
      return
    }
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: 'SELAH', text: shareText })
        setStatus('Shared.')
        return
      }
    } catch {
      // A cancelled or blocked share falls back to copying.
    }
    await handleCopy()
  }

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Verse card"
      title="Share the witness"
      footer={
        <div className="flex flex-wrap gap-2">
          <Btn size="sm" variant="outline" icon="copy" onClick={handleCopy}>Copy</Btn>
          <Btn size="sm" icon="share" onClick={handleShare}>Share</Btn>
          <Btn size="sm" variant="ghost" onClick={onClose}>Close</Btn>
        </div>
      }
    >
      <Segmented
        value={style}
        onChange={setStyle}
        options={[
          { value: 'classic', label: 'Classic' },
          { value: 'orange', label: 'Orange' },
        ]}
      />

      <div className={`mt-4 border p-2 ${orange ? 'border-accent bg-[#fff8f0]' : 'border-line bg-bg'}`}>
        <div className={`border px-5 py-7 text-center ${orange ? 'border-accent' : 'border-line'}`}>
          <p className={`text-[11px] font-black tracking-[0.36em] ${orange ? 'text-accent' : 'text-ink'}`}>SELAH</p>
          <p className="mt-2 text-[9px] font-semibold uppercase tracking-[0.24em] text-muted">Bible · Stories · Study</p>

          <svg viewBox="0 0 120 20" className={`mx-auto mt-6 h-5 w-28 ${orange ? 'text-accent' : 'text-ink'}`} fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
            <path d="M0 10h30l7-8 7 16 7-8h69" />
            <circle cx="37" cy="10" r="2" fill="currentColor" stroke="none" />
            <circle cx="51" cy="10" r="2" fill="currentColor" stroke="none" />
          </svg>

          <p className={`mt-5 font-serif text-[19px] leading-[1.7] ${orange ? 'text-[#3b1e0b]' : 'text-ink'}`}>{text || ''}</p>
          <p className={`mt-6 text-[10px] font-bold uppercase tracking-[0.18em] ${orange ? 'text-accent' : 'text-muted'}`}>{reference || ''}</p>

          <svg viewBox="0 0 120 20" className={`mx-auto mt-6 h-5 w-28 ${orange ? 'text-accent' : 'text-ink'}`} fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
            <path d="M0 10h69l7-8 7 16 7-8h30" />
          </svg>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowNote((value) => !value)}
        className="pressable mt-4 flex w-full items-center gap-2 text-left"
      >
        <Icon name="note" size={15} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 text-[11px] font-semibold text-ink">Add a reflection to the share</span>
        <Icon name={showNote ? 'chevronDown' : 'chevronRight'} size={14} className="shrink-0 text-muted" />
      </button>
      {showNote ? (
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="A short thought to include…"
          className="mt-2 min-h-[80px] w-full resize-y rounded-xl border border-line bg-bg px-3 py-2 text-[12px] text-ink outline-none placeholder:text-muted focus:border-accent"
        />
      ) : null}

      {status ? <p className="mt-3 text-center text-[11px] font-semibold text-muted" role="status">{status}</p> : null}
    </Modal>
  )
}
