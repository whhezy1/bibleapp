import React, { useEffect } from 'react'

const paths = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.8V21h14V9.8" /><path d="M9.5 21v-6.5h5V21" /></>,
  stories: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" /><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M8 7h8M8 11h6" /></>,
  bible: <><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22V4.5Z" /><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M9 7h7M9 11h5" /></>,
  play: <><path d="m8 5 11 7-11 7V5Z" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></>,
  chevronLeft: <path d="m15 18-6-6 6-6" />,
  chevronRight: <path d="m9 18 6-6-6-6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 10.6 6.8-4M8.6 13.4l6.8 4" /></>,
  bookmark: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
  bookmarkFilled: <path d="M6 3h12v18l-6-4-6 4V3Z" fill="currentColor" stroke="none" />,
  heart: <path d="M20.8 5.6a5.2 5.2 0 0 0-7.3 0L12 7.1l-1.5-1.5a5.2 5.2 0 0 0-7.3 7.3l1.5 1.5L12 21.2l7.3-6.8 1.5-1.5a5.2 5.2 0 0 0 0-7.3Z" />,
  heartFilled: <path d="M20.8 5.6a5.2 5.2 0 0 0-7.3 0L12 7.1l-1.5-1.5a5.2 5.2 0 0 0-7.3 7.3l1.5 1.5L12 21.2l7.3-6.8 1.5-1.5a5.2 5.2 0 0 0 0-7.3Z" fill="currentColor" stroke="none" />,
  flame: <path d="M12 22c4 0 7-2.8 7-6.6 0-4.6-4.2-6.4-3.3-11.4-3.1 1-5.2 3.4-5.2 6.1 0 1.2.4 2 .4 2S9.3 10.3 8 8.2C6.4 10 5 12.3 5 15.4 5 19.2 8 22 12 22Z" />,
  playCircle: <><circle cx="12" cy="12" r="9" /><path d="m10 8 6 4-6 4V8Z" /></>,
  pause: <><path d="M8 5v14M16 5v14" /></>,
  volume: <><path d="M4 9v6h4l5 4V5L8 9H4Z" /><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11" /></>,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  check: <path d="m5 13 4 4L19 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  star: <path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9L12 2.8Z" />,
  starFilled: <path d="m12 2.8 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9L12 2.8Z" fill="currentColor" stroke="none" />,
  download: <><path d="M12 3v12" /><path d="m7.5 11 4.5 4 4.5-4" /><path d="M4 20h16" /></>,
  upload: <><path d="M12 16V4" /><path d="m7.5 8 4.5-4 4.5 4" /><path d="M4 20h16" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1-2.8 2.8-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21h-4v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1L4.2 16.9l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3v-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1L7.1 5.2l.1.1a1.6 1.6 0 0 0 1.8.3 1.6 1.6 0 0 0 1-1.5V4h4v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1 2.8 2.8-.1.1a1.6 1.6 0 0 0-.3 1.8 1.6 1.6 0 0 0 1.5 1H21v4h-.2a1.6 1.6 0 0 0-1.4 1Z" /></>,
  note: <><path d="M5 3h14v18H5z" /><path d="M9 8h6M9 12h6M9 16h4" /></>,
  sparkles: <><path d="m12 3 1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  arrowRight: <path d="M4 12h16m-6-6 6 6-6 6" />,
  arrowLeft: <path d="M20 12H4m6 6-6-6 6-6" />,
  refresh: <><path d="M20 11a8 8 0 1 0-2.3 6.5" /><path d="M20 4v7h-7" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>,
  filter: <path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  trophy: <><path d="M7 4h10v6a5 5 0 0 1-10 0V4Z" /><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 15v4M8 21h8M10 19h4" /></>,
  shield: <><path d="M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5l-8-3Z" /><path d="m9 12 2 2 4-4" /></>,
  zap: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18" /></>,
  journal: <><path d="M4 4h16v16H4z" /><path d="M8 4v16M12 9h5M12 13h5" /></>,
  hero: <><path d="M12 2 4 6v6c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6l-8-4Z" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18c1-2.3 3-3.5 5.5-3.5s4.5 1.2 5.5 3.5" /></>,
  sound: <><path d="M4 9v6h4l5 4V5L8 9H4Z" /><path d="M17 8a6 6 0 0 1 0 8" /></>,
  back: <path d="M19 12H5m6 6-6-6 6-6" />,
  volumeOff: <><path d="M4 9v6h4l5 4V5L8 9H4Z" /><path d="m17 9 5 6M22 9l-5 6" /></>,
}

export function Icon({ name, size = 20, strokeWidth = 1.8, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name] || paths.info}
    </svg>
  )
}

export function Btn({ children, variant = 'primary', size = 'md', className = '', icon, ...props }) {
  const variants = {
    primary: 'bg-accent text-accent-ink border-accent',
    outline: 'bg-bg text-ink border-line',
    ghost: 'bg-transparent text-ink border-transparent',
    soft: 'bg-surface text-ink border-line',
  }
  const sizes = { sm: 'h-9 px-3 text-xs', md: 'h-11 px-4 text-sm', lg: 'h-12 px-5 text-sm' }
  return (
    <button
      className={`pressable inline-flex items-center justify-center gap-2 rounded-xl border font-semibold tracking-tight disabled:opacity-40 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 15 : 17} /> : null}
      {children}
    </button>
  )
}

export function IconBtn({ name, label, size = 18, className = '', ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`pressable inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-bg text-ink disabled:opacity-40 ${className}`}
      {...props}
    >
      <Icon name={name} size={size} />
    </button>
  )
}

export function Chip({ active = false, children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`pressable whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold tracking-wide ${active ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-bg text-ink'} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Card({ children, className = '', ...props }) {
  return (
    <div className={`rounded-2xl border border-line bg-bg p-4 ${className}`} {...props}>
      {children}
    </div>
  )
}

export function SectionHeader({ title, subtitle, action, onAction, icon }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {icon ? <Icon name={icon} size={16} className="text-muted" /> : null}
          <h2 className="text-[15px] font-bold tracking-tight text-ink">{title}</h2>
        </div>
        {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
      </div>
      {action ? (
        <button type="button" onClick={onAction} className="pressable shrink-0 text-xs font-semibold text-accent underline underline-offset-4">
          {action}
        </button>
      ) : null}
    </div>
  )
}

export function ProgressBar({ value = 0, className = '' }) {
  const percent = Math.min(100, Math.max(0, Number(value) || 0))
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-surface ${className}`}>
      <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${percent}%` }} />
    </div>
  )
}

export function Stat({ icon, value, label }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-line bg-bg px-2 py-3">
      <Icon name={icon} size={17} />
      <span className="mt-1 text-sm font-bold tabular-nums">{value}</span>
      <span className="text-[10px] uppercase tracking-[0.12em] text-muted">{label}</span>
    </div>
  )
}

export function Stars({ count = 0, size = 13 }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3].map((index) => (
        <Icon key={index} name={index <= count ? 'starFilled' : 'star'} size={size} />
      ))}
    </span>
  )
}

export function EmptyState({ icon = 'info', title, text, action, onAction }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-12 text-center">
      <Icon name={icon} size={28} className="text-muted" />
      <h3 className="mt-3 text-sm font-bold">{title}</h3>
      {text ? <p className="mt-1 text-xs leading-relaxed text-muted">{text}</p> : null}
      {action ? <Btn size="sm" className="mt-4" onClick={onAction}>{action}</Btn> : null}
    </div>
  )
}

export function Screen({ title, eyebrow, action, children, className = '' }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-4 pb-3 pt-3">
        {eyebrow ? <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">{eyebrow}</p> : null}
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.04em] text-ink">{title}</h1>
          {action}
        </div>
      </div>
      <div className={`thin-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-28 ${className}`}>{children}</div>
    </div>
  )
}

function useEscape(onClose) {
  useEffect(() => {
    const handler = (event) => { if (event.key === 'Escape') onClose?.() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])
}

export function Sheet({ open, onClose, title, eyebrow, children, footer }) {
  useEscape(onClose)
  if (!open) return null
  return (
    <div className="absolute inset-0 z-50 flex justify-center" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div className="animate-rise relative mt-auto flex max-h-[92%] w-full max-w-[430px] flex-col rounded-t-[28px] border border-line bg-bg shadow-shell">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            {eyebrow ? <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">{eyebrow}</p> : null}
            <h2 className="truncate text-lg font-bold tracking-tight">{title}</h2>
          </div>
          <IconBtn name="x" label="Close" onClick={onClose} className="h-9 w-9 shrink-0" size={16} />
        </div>
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="shrink-0 border-t border-line px-5 py-3">{footer}</div> : null}
      </div>
    </div>
  )
}

export function Modal({ open, onClose, title, eyebrow, children, footer }) {
  useEscape(onClose)
  if (!open) return null
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center px-5" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div className="animate-rise relative flex max-h-[86%] w-full max-w-[390px] flex-col overflow-hidden rounded-3xl border border-line bg-bg shadow-shell">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            {eyebrow ? <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">{eyebrow}</p> : null}
            <h2 className="truncate text-base font-bold tracking-tight">{title}</h2>
          </div>
          <IconBtn name="x" label="Close" onClick={onClose} className="h-9 w-9 shrink-0" size={16} />
        </div>
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="shrink-0 border-t border-line px-5 py-3">{footer}</div> : null}
      </div>
    </div>
  )
}

export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`flex rounded-xl border border-line bg-surface p-1 ${className}`}>
      {options.map((option) => {
        const optionValue = typeof option === 'string' ? option : option.value
        const label = typeof option === 'string' ? option : option.label
        return (
          <button
            key={optionValue}
            type="button"
            onClick={() => onChange(optionValue)}
            className={`pressable flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold tracking-wide ${value === optionValue ? 'bg-accent text-accent-ink' : 'text-muted'}`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
