import React from 'react'

interface VoxoraLogoProps {
  className?: string
  showText?: boolean
}

export function VoxoraLogo({ className = 'h-9 w-auto' }: VoxoraLogoProps) {
  return (
    <img
      src="/voxora-logo.png"
      alt="VOXORA – Inclusive Learning"
      className={`${className} object-contain select-none`}
    />
  )
}
