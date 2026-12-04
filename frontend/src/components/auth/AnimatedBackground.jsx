import React from 'react'

export default function AnimatedBackground({ imageSrc }) {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none">
      {/* ─── LAYER 1: 100VW × 100VH FULL-SCREEN BACKGROUND WITH SLIGHT BLUR & DARK OVERLAY ─── */}
      <img
        src={imageSrc}
        alt="Full-Screen Mountain Backdrop"
        className="w-full h-full object-cover object-center filter blur-[6px] brightness-[0.70] contrast-[1.05] scale-[1.04]"
      />
      {/* Subtle Atmospheric Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/25 to-black/45" />

      {/* Floating Ambient Cloud Layers */}
      <div
        className="absolute -top-[10%] -left-[10%] w-[120%] h-[120%] opacity-20 mix-blend-screen pointer-events-none animate-cloud-drift"
        style={{
          backgroundImage:
            'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.7) 0%, transparent 60%)',
          filter: 'blur(40px)',
        }}
      />
    </div>
  )
}
