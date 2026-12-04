import React from 'react'

export default function AuthContainer({ children }) {
  return (
    <div className="w-full max-w-[1080px] min-h-[580px] md:h-[620px] mx-auto relative select-none">
      {/* Outer Glow / Soft Ambient Depth */}
      <div className="absolute -inset-1.5 bg-gradient-to-tr from-[#641225]/20 via-[#EADBC8]/30 to-white/40 rounded-[34px] blur-xl opacity-75 pointer-events-none" />

      {/* Main Glassmorphic Vessel */}
      <div className="relative w-full h-full rounded-[28px] bg-[#FAF6F0]/88 backdrop-blur-2xl border border-white/70 shadow-[0_30px_70px_-15px_rgba(41,32,30,0.35),0_10px_30px_rgba(41,32,30,0.12),inset_0_1px_1px_rgba(255,255,255,0.8)] p-3 sm:p-4 overflow-hidden">
        {children}
      </div>
    </div>
  )
}

