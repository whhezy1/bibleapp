import React, { useEffect, useState } from 'react'
import BrandMark from './BrandMark.jsx'

export default function StartupSplash({ onDone, duration = 2600 }) {
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setLeaving(true), Math.max(0, duration - 240))
    const doneTimer = window.setTimeout(() => onDone?.(), duration)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
    }
  }, [duration, onDone])

  return (
    <button
      type="button"
      onClick={() => onDone?.()}
      className={`startup-splash${leaving ? ' is-leaving' : ''}`}
      aria-label="Skip Selah startup screen"
    >
      <span className="startup-splash__mark">
        <BrandMark className="h-20 w-20" />
      </span>
      <span className="startup-splash__title">SELAH</span>
      <span className="startup-splash__subtitle">Bible · Stories · Study</span>
      <span className="startup-splash__line" aria-hidden="true" />
    </button>
  )
}
