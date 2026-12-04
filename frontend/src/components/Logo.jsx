import React from 'react'

export default function Logo({ size = 'default', showTagline = true, className = '', transparent = false }) {
  const isLarge = size === 'large'
  const isSmall = size === 'small'

  return (
    <a
      href="#destinations"
      className={`group flex items-center gap-3.5 sm:gap-4 select-none outline-none transition-all duration-300 hover:scale-[1.02] ${
        transparent
          ? 'px-1 py-1 bg-transparent border-none shadow-none'
          : 'px-3.5 sm:px-4.5 py-2 sm:py-2.5 rounded-2xl sm:rounded-full bg-black/30 backdrop-blur-md border border-white/20 shadow-xl hover:border-amber-200/40 hover:bg-black/40'
      } ${className}`}
      aria-label="Ghumakkad Home"
      style={{
        textDecoration: 'none',
        boxShadow: transparent ? 'none' : '0 8px 30px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.15)',
        border: transparent ? 'none' : '1.5px solid rgba(248, 231, 190, 0.35)',
      }}
    >
      {/* ─── BESPOKE 3D SCENIC 'G' EMBLEM ─── */}
      <div
        className={`relative shrink-0 flex items-center justify-center transition-transform duration-500 ease-out group-hover:scale-105 ${
          isLarge
            ? 'w-16 h-16 sm:w-[4.5rem] sm:h-[4.5rem] lg:w-20 lg:h-20'
            : isSmall
              ? 'w-10 h-10'
              : 'w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14'
        }`}
      >
        {/* Soft Ambient Radial Warm Creme Glow */}
        <div className="absolute inset-0 bg-gradient-to-tr from-[#F8E7BE]/20 via-[#FDF0D5]/30 to-white/20 rounded-full blur-lg group-hover:blur-xl transition-all duration-300 opacity-90 pointer-events-none" />

        <img
          src="/logo.png"
          alt="Ghumakkad Emblem"
          className="w-full h-full object-contain relative z-10 drop-shadow-[0_4px_16px_rgba(0,0,0,0.55)]"
          loading="eager"
        />
      </div>

      {/* ─── TYPOGRAPHIC WORDMARK WITH BLACK BOUNDARY & WHITE/LIGHT CREME FILL ─── */}
      <div className="flex flex-col justify-center pr-1 sm:pr-2">
        <div className="flex items-center gap-1.5 leading-none">
          <span
            className={`relative inline-block font-handdrawn font-bold tracking-wide leading-none select-none ${
              isLarge
                ? 'text-4xl sm:text-5xl lg:text-6xl'
                : isSmall
                ? 'text-2xl'
                : 'text-3xl sm:text-4xl lg:text-[2.75rem]'
            }`}
            style={{ fontFamily: "'Architects Daughter', 'Patrick Hand', 'Kalam', cursive" }}
          >
            {/* 1. Black Boundary / Outline Layer (Tightly Neighboring the Text) */}
            <span
              aria-hidden="true"
              className="absolute inset-0 select-none pointer-events-none"
              style={{
                WebkitTextStroke: '4px #000000',
                color: '#000000',
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(0 2px 6px rgba(0, 0, 0, 0.9))',
              }}
            >
              Ghumakkad
            </span>

            {/* 2. Text Inside: White & Light Creme Gradient */}
            <span
              className="relative z-10 text-transparent bg-clip-text select-none"
              style={{
                backgroundImage: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF7 40%, #F8E7BE 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 1px 2px rgba(255, 255, 255, 0.4))',
              }}
            >
              Ghumakkad
            </span>
          </span>
        </div>

        {showTagline && (
          <div className="flex items-center gap-2 mt-1 sm:mt-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F8E7BE] animate-pulse shadow-[0_0_8px_rgba(248,231,190,0.8)]" />
            <span
              className="text-[11px] sm:text-xs font-semibold tracking-wider text-[#F8E7BE] leading-none font-brand opacity-95"
              style={{
                textShadow: '0 1px 3px rgba(0, 0, 0, 0.95), 0 0 1px #000',
              }}
            >
              AI Travel Companion
            </span>
          </div>
        )}
      </div>
    </a>
  )
}
