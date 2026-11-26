import React from 'react'
import { dayKey } from '../lib/data.js'
import { activityLevel } from '../lib/study.js'
import { DAILY_GOAL } from '../lib/store.jsx'

export function GoalRing({ value = 0, size = 82 }) {
  const done = Math.min(DAILY_GOAL, Math.max(0, Number(value) || 0))
  const percent = done / DAILY_GOAL
  const radius = 34
  const circumference = 2 * Math.PI * radius
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 82 82" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="41" cy="41" r={radius} fill="none" stroke="var(--line)" strokeWidth="6" />
        <circle
          cx="41"
          cy="41"
          r={radius}
          fill="none"
          className="ring-progress transition-all duration-500"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold leading-none tabular-nums text-ink">{done}/{DAILY_GOAL}</span>
        <span className="mt-1 text-[8px] font-bold uppercase tracking-[0.12em] text-muted">today</span>
      </div>
    </div>
  )
}

export function ActivityCalendar({ activity = {}, days = 28 }) {
  const today = new Date()
  const cells = Array.from({ length: days }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (days - 1 - index))
    const key = dayKey(date)
    return { key, label: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), level: activityLevel(activity[key]) }
  })
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell) => (
          <div
            key={cell.key}
            title={`${cell.label} · ${cell.level ? `${cell.level} activity` : 'no activity'}`}
            className="aspect-square rounded-[6px] border border-line"
            style={{ backgroundColor: `color-mix(in srgb, var(--accent) ${cell.level * 25}%, var(--surface))` }}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 text-[9px] text-muted">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className="h-2.5 w-2.5 rounded-[3px] border border-line"
            style={{ backgroundColor: `color-mix(in srgb, var(--accent) ${level * 25}%, var(--surface))` }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  )
}
