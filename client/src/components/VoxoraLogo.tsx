import React from 'react'

interface VoxoraLogoProps {
  className?: string
  showText?: boolean
}

export function VoxoraLogo({ className = 'w-9 h-9', showText = true }: VoxoraLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        {/* Speech bubble base (Deep Navy) */}
        <rect x="3" y="4" width="34" height="28" rx="8" fill="#1e3a8a" />
        <path d="M12 32L9 37L18 32H12Z" fill="#1e3a8a" />
        {/* Voice waveform bars (Teal & Soft Purple) */}
        <rect x="10" y="15" width="3" height="6" rx="1.5" fill="#14b8a6" />
        <rect x="15.5" y="10" width="3" height="16" rx="1.5" fill="#8b5cf6" />
        <rect x="21" y="12" width="3" height="12" rx="1.5" fill="#14b8a6" />
        <rect x="26.5" y="15" width="3" height="6" rx="1.5" fill="#ffffff" />
      </svg>
      {showText && (
        <div className="leading-tight">
          <span className="font-extrabold text-brand-600 dark:text-white text-lg tracking-tight">VOXORA</span>
          <p className="text-[10px] font-medium text-teal-600 dark:text-teal-400 uppercase tracking-wider leading-none">
            Inclusive Learning
          </p>
        </div>
      )}
    </div>
  )
}
