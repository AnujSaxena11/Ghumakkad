import React from 'react'
import {
  Compass,
  Users,
  BookmarkCheck,
  Clock,
} from 'lucide-react'

export default function CommunityHeader({
  activeTab = 'all', // 'all' | 'joined' | 'pending' | 'hosted'
  onTabChange,
  joinedTripsCount = 0,
  pendingSentCount = 0,
  incomingRequestsCount = 0,
}) {
  return (
    <header className="w-full space-y-5 pt-2">
      {/* ─── TOP BANNER: FULL-WIDTH HERO HEADLINE ─── */}
      <div className="w-full">
        <h1
          className="text-white text-4xl sm:text-5xl lg:text-6xl font-bold tracking-wide leading-none select-none"
          style={{
            fontFamily: "'Caveat', cursive",
            WebkitTextStroke: '1.3px #000000',
            paintOrder: 'stroke fill',
            textShadow: '1px 1px 0px #000, 2px 2px 0px #000, 3px 3px 0px #000, 4px 4px 0px #000, 5px 5px 0px #000, 6px 6px 0px #000, 0 8px 16px rgba(0,0,0,0.45)',
          }}
        >
          Explore Trips Together
        </h1>

        <p className="w-full text-xs sm:text-sm text-[#1A1816]/75 mt-3 leading-relaxed font-medium">
          Discover community-led expeditions published by passionate explorers, view authentic itineraries, and request to join fellow travellers on extraordinary journeys across India.
        </p>
      </div>

      {/* ─── FULL-WIDTH TAB SWITCHER ─── */}
      <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 border-b border-[#1A1816]/15 pb-0.5">
        <button
          type="button"
          onClick={() => onTabChange('all')}
          className={`pb-3 px-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'all'
              ? 'border-[#C1121F] text-[#C1121F]'
              : 'border-transparent text-[#1A1816]/60 hover:text-[#1A1816]'
          }`}
        >
          <Compass className="w-4 h-4 shrink-0" />
          <span>Discover All Trips</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('joined')}
          className={`pb-3 px-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'joined'
              ? 'border-[#C1121F] text-[#C1121F]'
              : 'border-transparent text-[#1A1816]/60 hover:text-[#1A1816]'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>My Joined Trips</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              activeTab === 'joined' ? 'bg-[#C1121F] text-white' : 'bg-stone-200 text-stone-700'
            }`}
          >
            {joinedTripsCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('pending')}
          className={`pb-3 px-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'pending'
              ? 'border-[#C1121F] text-[#C1121F]'
              : 'border-transparent text-[#1A1816]/60 hover:text-[#1A1816]'
          }`}
        >
          <Clock className="w-4 h-4 shrink-0" />
          <span>Pending Requests</span>
          {pendingSentCount > 0 ? (
            <span className="px-2 py-0.5 rounded-full bg-[#F5B82E] text-[#1A1816] text-[10px] font-black">
              {pendingSentCount}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-stone-200 text-stone-600 text-[10px] font-bold">
              0
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange('hosted')}
          className={`pb-3 px-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'hosted'
              ? 'border-[#C1121F] text-[#C1121F]'
              : 'border-transparent text-[#1A1816]/60 hover:text-[#1A1816]'
          }`}
        >
          <BookmarkCheck className="w-4 h-4" />
          <span>Trips I Host</span>
          {incomingRequestsCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#C1121F] text-[#FDF0D5] text-[10px] font-black">
              {incomingRequestsCount} new
            </span>
          )}
        </button>
      </div>
    </header>
  )
}
