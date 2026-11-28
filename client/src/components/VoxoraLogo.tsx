import React from 'react'

interface VoxoraLogoProps {
  className?: string
  showText?: boolean
}

export function VoxoraLogo({ className = 'w-9 h-9', showText = true }: VoxoraLogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/voxora-logo.jpg"
        alt="VOXORA"
        className={`${className} rounded-xl object-cover shrink-0`}
      />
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
