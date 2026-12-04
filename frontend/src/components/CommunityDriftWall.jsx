import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MapPin,
  ArrowRight,
  ShieldCheck,
  Send,
  Sparkles,
  Compass,
} from 'lucide-react'

export default function CommunityDriftWall({
  className = '',
  height = 'calc(100vh - 140px)',
  trips = null,
  searchQuery = '',
  selectedCategory = 'All',
  onTripSelect,
  onRequestJoin,
  onInquire,
}) {
  const navigate = useNavigate()
  const [selectedPreview, setSelectedPreview] = useState(null)

  // Display only trips supplied by the live caller.
  const baseTrips = useMemo(() => {
    const pool = Array.isArray(trips) ? trips : []

    // Strict deduplication by uppercase trip code so each trip is completely unique
    const seen = new Set()
    const unique = []
    for (const t of pool) {
      // Exclude completed voyages and full capacity voyages
      const isCompleted = t.status === 'completed' || t.isCompleted === true
      const spots = t.spotsRemaining ?? t.spotsLeft ?? (t.maxPeople ? t.maxPeople - (t.memberCount || t.members?.length || 0) : 2)
      if (isCompleted || spots <= 0) continue

      const codeKey = (t.code || t.id || t.title || '').trim().toUpperCase()
      if (codeKey && !seen.has(codeKey)) {
        seen.add(codeKey)
        unique.push({
          id: t.id || t.code,
          code: t.code,
          title: t.title,
          destination: t.destination,
          whereTo: t.destination,
          hostName: t.hostName || t.host || t.organizer || 'Expedition Host',
          host: t.hostName || t.host || t.organizer || 'Expedition Host',
          dates: t.dates || 'Upcoming',
          cost: t.cost || t.budget || 'Shared Cost',
          subtitle: `${t.duration || 'Expedition'} • ${t.cost || t.budget || 'Shared'}`,
          spotsRemaining: spots,
          spotsLeft: spots,
          badge: `${spots} SPOTS`,
          category: t.category || 'High Altitude',
          tagline: t.description || t.tagline || 'Original community voyage.',
        })
      }
    }
    return unique
  }, [trips])

  // 2. Filter trips based on search query dynamically (STRICTLY 1-TO-1, ZERO DUPLICACY)
  const filteredWallTrips = useMemo(() => {
    return baseTrips.filter((t) => {
      const matchCat = selectedCategory === 'All' || t.category === selectedCategory
      const query = searchQuery.toLowerCase().trim()
      const matchSearch =
        !query ||
        t.title.toLowerCase().includes(query) ||
        (t.destination && t.destination.toLowerCase().includes(query)) ||
        (t.hostName && t.hostName.toLowerCase().includes(query)) ||
        (t.code && t.code.toLowerCase().includes(query)) ||
        (t.tagline && t.tagline.toLowerCase().includes(query))
      return matchCat && matchSearch
    })
  }, [baseTrips, searchQuery, selectedCategory])

  const handleCardClick = (trip) => {
    if (onTripSelect) {
      onTripSelect(trip)
    } else {
      setSelectedPreview(trip)
    }
  }

  // Pre-calculate heights for Pinterest masonry rhythm (210px, 260px, 230px, 280px)
  const getCardHeight = (index) => {
    const pattern = [230, 270, 215, 260, 240, 280, 225, 250]
    return pattern[index % pattern.length]
  }

  return (
    <div className={`relative w-full overflow-hidden ${className}`}>
      
      {/* ─── PINTEREST-STYLE USER SCROLLABLE MASONRY STREAM ─── */}
      <div
        className="w-full overflow-y-auto px-4 sm:px-8 lg:px-12 py-3 scroll-smooth select-none focus:outline-none"
        style={{
          height: typeof height === 'number' ? `${height}px` : height,
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(193, 18, 31, 0.3) transparent',
        }}
        tabIndex={0}
      >
        {/* Result Status Counter */}
        {searchQuery.trim() && (
          <div className="mb-4 flex items-center justify-between text-xs text-[#1A1816]/75 font-semibold bg-white/60 backdrop-blur-md px-4 py-2 rounded-2xl border border-[#C1121F]/15">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#C1121F]" />
              <span>
                Found <strong>{filteredWallTrips.length}</strong> unique {filteredWallTrips.length === 1 ? 'voyage' : 'voyages'} matching “{searchQuery}”
              </span>
            </div>
            <span className="text-[11px] font-mono text-[#C1121F] font-bold">100% Unique • No duplicates</span>
          </div>
        )}

        {/* ─── EMPTY STATE: NO MATCHING TRIPS ─── */}
        {filteredWallTrips.length === 0 ? (
          <div className="min-h-[380px] flex flex-col items-center justify-center text-center p-8 bg-white/50 backdrop-blur-sm rounded-3xl border border-[#C1121F]/20 max-w-md mx-auto my-12 shadow-sm">
            <div className="w-16 h-16 rounded-full bg-[#C1121F]/10 flex items-center justify-center text-[#C1121F] mb-4">
              <Compass className="w-8 h-8 stroke-[1.8] animate-spin-slow" />
            </div>
            <h3 className="font-brand font-black text-xl text-[#1A1816] mb-1">
              No expeditions found
            </h3>
            <p className="text-xs text-[#1A1816]/70 leading-relaxed mb-4">
              We couldn’t find any voyages matching “<strong>{searchQuery}</strong>”. Try searching for “Apoorv”, “Himachal”, “Spiti”, or “Kerala”.
            </p>
          </div>
        ) : (
          /* ─── PINTEREST MULTI-COLUMN STREAM (EACH TRIP APPEARS EXACTLY ONCE) ─── */
          <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-5 space-y-5 pb-24">
            {filteredWallTrips.map((trip, index) => {
              const cardHeight = getCardHeight(index)

              return (
                <div
                  key={trip.code || trip.id}
                  onClick={() => handleCardClick(trip)}
                  className="break-inside-avoid relative rounded-2xl overflow-hidden shadow-lg border border-white/20 group cursor-pointer transition-all duration-300 ease-out hover:-translate-y-2 hover:shadow-[0_20px_35px_-10px_rgba(0,0,0,0.5),0_0_0_2px_rgba(245,184,46,0.6)]"
                  style={{ height: `${cardHeight}px` }}
                  role="button"
                  tabIndex={0}
                  aria-label={trip.title}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-[#FFF9ED] via-[#F5E5C9] to-[#EED7B8]" />
                  <div className="absolute -right-10 -top-12 h-48 w-48 rounded-full border border-[#C1121F]/10" />
                  <div className="absolute -right-3 -top-5 h-32 w-32 rounded-full border border-[#C1121F]/10" />
                  <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-white/70 to-transparent" />

                  {/* ── TOP BADGES: CODE (LEFT) & SPOTS REMAINING (RIGHT) ── */}
                  <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none z-10">
                    <span className="px-2.5 py-0.5 rounded-md bg-white/80 backdrop-blur-md border border-[#C1121F]/15 text-[9.5px] font-bold text-[#1A1816] shadow-sm">
                      {trip.category}
                    </span>

                    {(trip.spotsRemaining !== undefined || trip.spotsLeft !== undefined) && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#C1121F]/90 backdrop-blur-md border border-[#C1121F]/40 text-[9px] font-mono font-black text-white uppercase tracking-wider shadow-sm">
                        {trip.spotsRemaining ?? trip.spotsLeft} SPOTS
                      </span>
                    )}
                  </div>

                  {/* ── BOTTOM METADATA: TRIP NAME, DESTINATION & CREATED BY ── */}
                  <div className="absolute inset-0 p-4 flex flex-col justify-center pointer-events-none z-10 transition-transform duration-300 group-hover:translate-y-[-2px]">
                    {/* 1. Trip Name */}
                    <h3 className="text-sm font-brand font-black text-[#1A1816] tracking-wide line-clamp-2 leading-snug">
                      {trip.title}
                    </h3>

                    {/* 2. Destination / Route */}
                    <div className="text-[11px] text-[#C1121F] font-semibold tracking-tight truncate flex items-center gap-1 mt-2 leading-none">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{trip.destination || trip.whereTo || 'Route to be confirmed'}</span>
                    </div>

                    <div className="mt-3 border-t border-[#1A1816]/10 pt-2 text-[10px] font-semibold text-[#1A1816]/65">
                      {trip.dates} · {trip.hostName || trip.host || 'Explorer'}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ─── EXPEDITION PREVIEW / JOIN MODAL (When any card is clicked) ─── */}
      {selectedPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setSelectedPreview(null)}
        >
          <div
            className="rounded-3xl max-w-md w-full p-6 text-[#1A1816] relative shadow-2xl border-2 border-[#C1121F]/25 animate-in zoom-in-95 duration-200"
            style={{
              background: 'linear-gradient(150deg, #FFFFFF 0%, #FAF3E4 50%, #F5E6CC 100%)',
              boxShadow: '0 25px 60px -12px rgba(0, 0, 0, 0.45)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setSelectedPreview(null)}
              className="absolute top-4 right-4 w-7 h-7 rounded-full bg-[#C1121F]/10 hover:bg-[#C1121F]/20 text-[#C1121F] font-bold text-xs flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>

            <div className="relative rounded-2xl overflow-hidden min-h-44 mb-4 border border-[#1A1816]/10 shadow-sm bg-gradient-to-br from-[#FFF9ED] via-[#F5E5C9] to-[#EED7B8] p-5 flex flex-col justify-center">
              <span className="text-[10px] font-mono font-bold text-[#C1121F]">#{selectedPreview.code}</span>
              <h4 className="font-brand font-black text-lg leading-tight mt-2">{selectedPreview.title}</h4>
              <p className="text-xs text-[#C1121F] font-semibold flex items-center gap-1 mt-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>{selectedPreview.destination}</span>
              </p>
              <p className="text-[11px] text-[#1A1816]/65 mt-2">{selectedPreview.dates}</p>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-3 gap-2 py-2 border-y border-[#1A1816]/10 mb-3 text-center">
              <div>
                <span className="text-[10px] font-mono text-[#1A1816]/55 uppercase block">Dates</span>
                <span className="text-xs font-bold text-[#1A1816] line-clamp-1">{selectedPreview.dates.split('–')[0]}</span>
              </div>
              <div className="border-x border-[#1A1816]/10">
                <span className="text-[10px] font-mono text-[#1A1816]/55 uppercase block">Budget</span>
                <span className="text-xs font-bold text-[#C1121F]">{selectedPreview.cost || 'Shared'}</span>
              </div>
              <div>
                <span className="text-[10px] font-mono text-[#1A1816]/55 uppercase block">Availability</span>
                <span className="text-xs font-bold text-[#1A1816]">{selectedPreview.spotsRemaining ?? selectedPreview.spotsLeft ?? 2} Spots Left</span>
              </div>
            </div>

            {/* Tagline / Description */}
            <p className="text-xs text-[#1A1816]/75 leading-relaxed mb-4">
              {selectedPreview.tagline}
            </p>

            {/* Host Attestation */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF0DD] border border-[#C1121F]/15 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#C1121F] text-[#FDF0D5] font-bold text-xs flex items-center justify-center">
                  {(selectedPreview.hostName || selectedPreview.host || 'E')[0]}
                </div>
                <div className="text-[11px] leading-tight">
                  <span className="text-[#1A1816]/55 block font-mono text-[9px] uppercase">EXPEDITION HOST</span>
                  <span className="font-bold text-[#1A1816]">{selectedPreview.hostName || selectedPreview.host}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>Verified</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (onRequestJoin) {
                    onRequestJoin(selectedPreview)
                  }
                  setSelectedPreview(null)
                }}
                className="flex-1 py-2.5 rounded-full bg-[#FAF0DD] hover:bg-[#F5E6CC] border border-[#C1121F]/25 text-[#C1121F] font-bold text-xs uppercase tracking-wider shadow-2xs hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Request to Join</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedPreview(null)
                  navigate(`/trip/${encodeURIComponent(selectedPreview.code)}`)
                }}
                className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#C1121F] via-[#9E1B32] to-[#780000] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>View Full Trip</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
