import React from 'react'

export default function AuthFlipCard({
  isFlipped = false,
  signInFace,
  signUpFace,
}) {
  return (
    <div
      className="w-full md:w-[56%] h-full relative"
      style={{ perspective: '1600px' }}
    >
      {/* 3D Transform Rotator Container */}
      <div
        className="w-full h-full relative"
        style={{
          transformStyle: 'preserve-3d',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          transition: 'transform 700ms cubic-bezier(0.68, -0.15, 0.27, 1.15)',
        }}
      >
        {/* ══════════════════════════════════════════════════════════════════
            FRONT FACE: SIGN IN (0 DEG)
           ══════════════════════════════════════════════════════════════════ */}
        <div
          className="w-full h-full flex flex-col justify-between px-3 sm:px-6 lg:px-8 py-2 sm:py-4 overflow-y-auto"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          {signInFace}
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            BACK FACE: SIGN UP (180 DEG)
           ══════════════════════════════════════════════════════════════════ */}
        <div
          className="absolute inset-0 w-full h-full flex flex-col justify-between px-3 sm:px-6 lg:px-8 py-2 sm:py-4 overflow-y-auto"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
        >
          {signUpFace}
        </div>
      </div>
    </div>
  )
}
