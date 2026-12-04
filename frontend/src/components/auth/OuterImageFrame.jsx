import React from 'react'

export default function OuterImageFrame({ children, imageSrc }) {
  return (
    <div className="relative w-[92%] max-w-[1380px] h-[88vh] min-h-[620px] max-h-[880px] rounded-[30px] overflow-hidden border border-white/35 shadow-[0_30px_90px_rgba(0,0,0,0.55),0_0_1px_1px_rgba(255,255,255,0.4)] flex items-center justify-center p-3 sm:p-6 lg:p-8">
      {/* ─── LAYER 2: SHARPER, MORE VIBRANT PRESENTATION OF THE EXACT SAME IMAGE ─── */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
        <img
          src={imageSrc}
          alt="Himalayan Vista Frame"
          className="w-full h-full object-cover object-center filter brightness-[0.85] contrast-[1.12] saturate-[1.08] scale-[1.01]"
        />
        {/* Subtle warm depth vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/15 to-black/35" />
      </div>

      {/* ─── LAYER 3 CONTAINER (NESTED CENTRALLY INSIDE LAYER 2) ─── */}
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        {children}
      </div>
    </div>
  )
}
