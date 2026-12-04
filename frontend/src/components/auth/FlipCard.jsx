import React from 'react'

export default function FlipCard({
  mode = 'signin',
  signInContent,
  signUpContent,
}) {
  const isSignUp = mode === 'signup'

  // Shared Left Art Window Component
  const LeftArtwork = ({ tag = 'THE WORLD IS WAITING', quote = 'Discover places beyond imagination.' }) => (
    <div className="relative w-full h-[180px] sm:h-[220px] md:h-full md:w-[46%] rounded-[20px] overflow-hidden shrink-0 shadow-inner group">
      {/* Cinematic Visual Base */}
      <img
        src="/images/2b1af207800154a9518750da14e4545b.gif"
        alt="Himalayan Expedition"
        className="w-full h-full object-cover object-center filter brightness-[0.88] contrast-[1.08] saturate-[0.95] transition-transform duration-1000 group-hover:scale-105"
      />

      {/* Subtle Crimson & Champagne Color Grading Overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(41, 32, 30, 0.25) 0%, rgba(100, 18, 37, 0.3) 50%, rgba(41, 32, 30, 0.85) 100%)',
        }}
      />

      {/* Top Brand Identity Badge */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-white pointer-events-none z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/35 backdrop-blur-md border border-white/25 shadow-sm">
          <img src="/logo.png" alt="Ghumakkad" className="w-4 h-4 object-contain" />
          <span className="text-[10px] font-bold tracking-[0.2em] text-[#F7F0E6] uppercase font-sans-premium">
            GHUMAKKAD
          </span>
        </div>

        {/* Small Decorative Compass Illustration */}
        <div className="w-7 h-7 rounded-full bg-black/35 backdrop-blur-md border border-white/20 flex items-center justify-center">
          <svg className="w-4 h-4 text-[#EADBC8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="9" />
            <polygon points="12 4 14.5 12 12 20 9.5 12" fill="#8F1830" opacity="0.9" />
            <circle cx="12" cy="12" r="1.5" fill="#F7F0E6" />
          </svg>
        </div>
      </div>

      {/* Editorial Caption near bottom */}
      <div className="absolute bottom-5 left-5 right-5 text-white pointer-events-none z-10">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#EADBC8] animate-pulse" />
          <span className="text-[10px] font-bold tracking-[0.22em] text-[#EADBC8] uppercase font-sans-premium">
            {tag}
          </span>
        </div>
        <p className="text-sm sm:text-base font-editorial font-medium text-[#F7F0E6] leading-snug drop-shadow-md">
          "{quote}"
        </p>
        <span className="inline-block mt-2 text-[10px] tracking-widest text-[#EADBC8]/70 uppercase font-sans-premium">
          AI Travel Companion • India & Beyond
        </span>
      </div>
    </div>
  )

  return (
    <div className="w-full h-full relative" style={{ perspective: '2000px' }}>
      <div
        className={`w-full h-full relative transition-transform duration-700 ease-[cubic-bezier(0.34,1.25,0.64,1)] ${
          isSignUp ? '[transform:rotateY(180deg)]' : '[transform:rotateY(0deg)]'
        }`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* ══════════════════════════════════════════════════════════════════
            FRONT FACE: SIGN IN
           ══════════════════════════════════════════════════════════════════ */}
        <div
          className="w-full h-full flex flex-col md:flex-row gap-4 sm:gap-6 lg:gap-8 items-stretch"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {/* Left Section: ~46% width Artwork */}
          <LeftArtwork
            tag="THE WORLD IS WAITING"
            quote="Discover places beyond imagination."
          />

          {/* Right Section: ~54% width Form Container */}
          <div className="w-full md:w-[54%] h-full flex flex-col justify-center px-2 sm:px-6 lg:px-8 py-2 overflow-y-auto">
            {signInContent}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            BACK FACE: SIGN UP (ROTATED 180 DEG)
           ══════════════════════════════════════════════════════════════════ */}
        <div
          className="absolute inset-0 w-full h-full flex flex-col md:flex-row gap-4 sm:gap-6 lg:gap-8 items-stretch [transform:rotateY(180deg)]"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {/* Left Section: ~46% width Artwork */}
          <LeftArtwork
            tag="BEGIN YOUR EXPEDITION"
            quote="Every mountain peak is within reach if you simply keep climbing."
          />

          {/* Right Section: ~54% width Form Container */}
          <div className="w-full md:w-[54%] h-full flex flex-col justify-center px-2 sm:px-6 lg:px-8 py-2 overflow-y-auto">
            {signUpContent}
          </div>
        </div>
      </div>
    </div>
  )
}

