import React from 'react'

export default function BrandMark({ className = 'h-8 w-8', title = 'Selah logo' }) {
  return (
    <svg className={className} viewBox="0 0 64 64" role="img" aria-labelledby="selah-brand-title">
      <title id="selah-brand-title">{title}</title>
      <rect x="2" y="2" width="60" height="60" rx="17" fill="#000000" stroke="#ffffff" strokeWidth="2" />
      <path
        d="M32 18.5c-5.2-4-11.3-5.1-17.5-4.1v30.7c6.2-1 12.3.1 17.5 4.1 5.2-4 11.3-5.1 17.5-4.1V14.4c-6.2-1-12.3 0-17.5 4.1Z"
        fill="#ffffff"
      />
      <path d="M32 18.5v30.7" stroke="#f97316" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M21.5 25h6M21.5 31h6M36.5 25h6M36.5 31h6" stroke="#000000" strokeOpacity="0.72" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 52.5h32" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
