import React from 'react'

export default function TravelImagePanel({ imageSrc }) {
  return (
    <div className="relative w-full h-[200px] sm:h-[240px] md:h-full md:w-[44%] rounded-[20px] overflow-hidden shadow-inner border border-black/5 bg-slate-900 shrink-0 group select-none">
      {/* ─── LAYER 3 LEFT: FOCUSED CROP OF THE SAME IMAGE ─── */}
      <img
        src={imageSrc}
        alt="Ghumakkad Travel Panorama"
        className="w-full h-full object-cover object-center filter brightness-[0.92] contrast-[1.10] saturate-[1.05] transition-transform duration-1000 group-hover:scale-105"
      />
      {/* Editorial Gradient & Tint */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(41, 32, 30, 0.25) 0%, rgba(100, 18, 37, 0.2) 45%, rgba(41, 32, 30, 0.85) 100%)',
        }}
      />

      {/* Top Brand Pill & Compass Emblem */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-white pointer-events-none z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/25 shadow-sm">
          <img src="/logo.png" alt="Ghumakkad" className="w-4 h-4 object-contain" />
          <span className="text-[10px] font-bold tracking-[0.2em] text-[#F7F0E6] uppercase font-sans-premium">
            GHUMAKKAD
          </span>
        </div>

        {/* Small Decorative Compass Illustration */}
        <div className="w-7 h-7 rounded-full bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center">
          <svg className="w-4 h-4 text-[#EADBC8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="9" />
            <polygon points="12 4 14.5 12 12 20 9.5 12" fill="#8F1830" opacity="0.9" />
            <circle cx="12" cy="12" r="1.5" fill="#F7F0E6" />
          </svg>
        </div>
      </div>

      {/* Bottom Editorial Caption */}
      <div className="absolute bottom-5 left-5 right-5 text-white pointer-events-none z-10">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#EADBC8] animate-pulse" />
          <span className="text-[10px] font-bold tracking-[0.22em] text-[#EADBC8] uppercase font-sans-premium">
            THE WORLD IS WAITING
          </span>
        </div>
        <p className="text-sm sm:text-base font-editorial font-medium text-[#F7F0E6] leading-snug drop-shadow-md">
          "Discover places beyond imagination."
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-[10px] tracking-widest text-[#EADBC8]/80 uppercase font-sans-premium font-semibold">
            GHUMAKKAD
          </span>
          <span className="text-[#EADBC8]/50 text-[10px]">•</span>
          <span className="text-[10px] tracking-widest text-[#EADBC8]/70 uppercase font-sans-premium">
            AI Travel Companion
          </span>
        </div>
      </div>
    </div>
  )
}
