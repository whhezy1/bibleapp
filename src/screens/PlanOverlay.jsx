import React from 'react'
import { plans } from '../lib/data.js'
import { currentSeason } from '../lib/study.js'
import { useApp } from '../lib/store.jsx'
import { Btn, EmptyState, Icon, ProgressBar, Sheet } from '../components/ui.jsx'

export default function PlanOverlay({ planId, onClose }) {
  const { state, completePlanDay } = useApp()
  const plan = (Array.isArray(plans) ? plans : []).find((item) => item && item.id === planId)
  const days = plan && Array.isArray(plan.days) ? plan.days : []
  const completed = Array.isArray(state.planProgress?.[planId]) ? state.planProgress[planId] : []
  const done = days.filter((_, index) => completed.includes(index + 1)).length
  const percent = days.length ? Math.round((done / days.length) * 100) : 0

  return (
    <Sheet open onClose={onClose} eyebrow="Guided reading" title={plan ? plan.title : 'Plan unavailable'}>
      {!plan ? (
        <EmptyState icon="bible" title="Plan not found" text="This reading plan could not be opened." />
      ) : (
        <>
          {plan.subtitle ? <p className="text-[13px] leading-relaxed text-muted">{plan.subtitle}</p> : null}
          <div className="mt-4 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            <span>{done} of {days.length} days complete</span>
            <span className="tabular-nums">{percent}%</span>
          </div>
          <ProgressBar className="mt-2" value={percent} />

          <div className="mt-4 rounded-xl border border-line bg-soft p-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{currentSeason()} calendar</p>
              <p className="text-[10px] font-semibold text-accent">{done}/{days.length} days</p>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {days.map((_, index) => {
                const isDone = completed.includes(index + 1)
                return (
                  <span
                    key={index}
                    title={`Day ${index + 1}${isDone ? ' complete' : ''}`}
                    className={`flex aspect-square items-center justify-center rounded-md border text-[10px] font-bold tabular-nums ${isDone ? 'border-accent bg-accent text-accent-ink' : 'border-line text-muted'}`}
                  >
                    {index + 1}
                  </span>
                )
              })}
            </div>
          </div>

          <div className="mt-3">
            {days.map((day, index) => {
              const isDone = completed.includes(index + 1)
              return (
                <div key={index} className="flex gap-3 border-b border-line py-4 last:border-b-0">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-[11px] font-bold ${isDone ? 'bg-accent text-accent-ink' : 'text-muted'}`}>
                    {isDone ? <Icon name="check" size={14} /> : index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-[13px] leading-relaxed ${isDone ? 'text-muted' : 'text-ink'}`}>{day}</p>
                    <div className="mt-2">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
                          <Icon name="check" size={13} /> Done
                        </span>
                      ) : (
                        <Btn size="sm" variant="outline" onClick={() => completePlanDay(planId, index + 1)}>Mark done</Btn>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
            {!days.length ? (
              <p className="py-6 text-center text-xs text-muted">No daily readings are available for this plan.</p>
            ) : null}
          </div>
        </>
      )}
    </Sheet>
  )
}
