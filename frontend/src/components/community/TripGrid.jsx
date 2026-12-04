import React, { useState, useEffect, useRef } from 'react'
import { Compass, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react'
import TripCard from './TripCard'
import { TripGridSkeleton } from './TripSkeleton'
import { checkDateOverlap, checkPendingOverlap } from '../../services/communityService'

const PAGE_SIZE = 6

function getPageNumbers(current, total) {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  if (current <= 3) {
    return [1, 2, 3, 4, '...', total]
  }
  if (current >= total - 2) {
    return [1, '...', total - 3, total - 2, total - 1, total]
  }
  return [1, '...', current - 1, current, current + 1, '...', total]
}

export default function TripGrid({
  trips = [],
  hasPublicTrips = false,
  loading = false,
  error = null,
  onResetFilters,
  onViewDetails,
  onRequestJoin,
  currentUser,
  userJoinedTrips = [],
  sentRequests = [],
}) {
  const [currentPage, setCurrentPage] = useState(1)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const gridTopRef = useRef(null)
  const tripListKey = trips.map((trip) => trip?.code || trip?.id || '').join('|')
  const prevTripListKeyRef = useRef(tripListKey)
  const hasCompletedInitialLoadRef = useRef(false)

  // Only transition when the visible trip identities change, not when request/member state refreshes.
  useEffect(() => {
    if (prevTripListKeyRef.current === tripListKey) return

    prevTripListKeyRef.current = tripListKey
    setCurrentPage(1)

    if (loading) return
    if (!hasCompletedInitialLoadRef.current) {
      hasCompletedInitialLoadRef.current = true
      return
    }

    setIsTransitioning(true)
    const timer = setTimeout(() => setIsTransitioning(false), 350)
    return () => clearTimeout(timer)
  }, [tripListKey, loading])

  // Handle page navigation with smooth scroll and skeleton transition
  const handlePageChange = (newPage) => {
    const totalPages = Math.ceil(trips.length / PAGE_SIZE) || 1
    if (newPage < 1 || newPage > totalPages || newPage === currentPage || isTransitioning) {
      return
    }

    setIsTransitioning(true)
    setCurrentPage(newPage)

    // Smooth scroll up to top of grid
    if (gridTopRef.current) {
      const yOffset = -90 // Offset for sticky navbar
      const y = gridTopRef.current.getBoundingClientRect().top + window.pageYOffset + yOffset
      window.scrollTo({ top: y, behavior: 'smooth' })
    }

    const timer = setTimeout(() => {
      setIsTransitioning(false)
    }, 380)

    return () => clearTimeout(timer)
  }

  // Initial loading state
  if (loading) {
    return <TripGridSkeleton count={PAGE_SIZE} />
  }

  // Error State
  if (error) {
    return (
      <div className="min-h-[320px] flex flex-col items-center justify-center text-center p-8 bg-white/70 backdrop-blur-md rounded-3xl border border-[#C1121F]/20 max-w-md mx-auto my-8 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center text-2xl mb-3">
          ⚠️
        </div>
        <h3 className="font-brand font-black text-lg text-[#1A1816] mb-1">
          Unable to load expeditions
        </h3>
        <p className="text-xs text-[#1A1816]/70 mb-4">{error}</p>
        <button
          type="button"
          onClick={onResetFilters}
          className="px-4 py-2 rounded-full bg-[#C1121F] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider cursor-pointer"
        >
          Try Again
        </button>
      </div>
    )
  }

  // Empty State (No trips matching search or filters)
  if (!trips || trips.length === 0) {
    return (
      <div className="min-h-[360px] flex flex-col items-center justify-center text-center p-8 bg-white/70 backdrop-blur-md rounded-3xl border border-[#C1121F]/20 max-w-lg mx-auto my-8 shadow-sm">
        <div className="w-16 h-16 rounded-3xl bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center mb-4">
          <Compass className="w-8 h-8 stroke-[1.8] animate-spin-slow" />
        </div>
        <h3 className="font-brand font-black text-xl text-[#1A1816] mb-1.5">
          {hasPublicTrips ? 'No matching trips found' : 'No public trips available'}
        </h3>
        <p className="text-xs text-[#1A1816]/70 leading-relaxed max-w-xs mb-5">
          {hasPublicTrips
            ? 'We couldn’t find any public trips matching your search query or filters. Try clearing your search or exploring another destination.'
            : 'There are no public trips right now. Check back later for new trips.'}
        </p>
        {hasPublicTrips && (
          <button
            type="button"
            onClick={onResetFilters}
            className="px-5 py-2.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All Filters</span>
          </button>
        )}
      </div>
    )
  }

  // Compute pagination slices (8 per page)
  const totalPages = Math.ceil(trips.length / PAGE_SIZE) || 1
  const effectivePage = Math.min(currentPage, totalPages)
  const startIndex = (effectivePage - 1) * PAGE_SIZE
  const endIndex = Math.min(startIndex + PAGE_SIZE, trips.length)
  const displayedTrips = trips.slice(startIndex, endIndex)
  const pageNumbers = getPageNumbers(effectivePage, totalPages)

  return (
    <div ref={gridTopRef} className="space-y-6">
      {/* ─── GRID HEADER SUMMARY & TOP PAGINATION BAR (BROUGHT HERE) ─── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#C1121F] animate-pulse shrink-0" />
          <p className="text-xs font-semibold text-[#1A1816]/80">
            Showing <strong className="text-[#1A1816] font-bold">{startIndex + 1}–{endIndex}</strong> of{' '}
            <strong className="text-[#1A1816] font-bold">{trips.length}</strong> expeditions
          </p>
        </div>

        {/* Top Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5 bg-white/95 backdrop-blur-md p-1 rounded-2xl border border-stone-200/90 shadow-2xs self-end sm:self-auto">
            {/* Prev Button */}
            <button
              type="button"
              onClick={() => handlePageChange(effectivePage - 1)}
              disabled={effectivePage === 1 || isTransitioning}
              className={`px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all ${
                effectivePage === 1 || isTransitioning
                  ? 'text-stone-300 cursor-not-allowed'
                  : 'text-stone-700 hover:text-stone-900 hover:bg-[#FDF0D5]/70 cursor-pointer active:scale-95'
              }`}
              aria-label="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            {/* Page Number Pills */}
            {pageNumbers.map((num, idx) => {
              if (num === '...') {
                return (
                  <span
                    key={`top-ellipsis-${idx}`}
                    className="px-1.5 py-0.5 text-xs font-bold text-stone-400 select-none"
                  >
                    …
                  </span>
                )
              }
              const isCurrent = num === effectivePage
              return (
                <button
                  key={`top-page-${num}`}
                  type="button"
                  onClick={() => handlePageChange(num)}
                  disabled={isTransitioning}
                  className={`min-w-[28px] h-7 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                    isCurrent
                      ? 'bg-[#1A1816] text-[#FDF0D5] shadow-xs scale-105'
                      : 'text-stone-700 hover:text-stone-900 hover:bg-[#FDF0D5]/70'
                  }`}
                  aria-current={isCurrent ? 'page' : undefined}
                >
                  {num}
                </button>
              )
            })}

            {/* Next Button */}
            <button
              type="button"
              onClick={() => handlePageChange(effectivePage + 1)}
              disabled={effectivePage === totalPages || isTransitioning}
              className={`px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all ${
                effectivePage === totalPages || isTransitioning
                  ? 'text-stone-300 cursor-not-allowed'
                  : 'text-stone-700 hover:text-stone-900 hover:bg-[#FDF0D5]/70 cursor-pointer active:scale-95'
              }`}
              aria-label="Next page"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ─── RESPONSIVE CARD GRID / SKELETON TRANSITION ─── */}
      {isTransitioning ? (
        <div className="transition-opacity duration-200">
          <TripGridSkeleton count={PAGE_SIZE} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 animate-in fade-in duration-300">
          {displayedTrips.map((trip) => {
            const overlap = checkDateOverlap(trip, userJoinedTrips)
            const pendingOverlap = checkPendingOverlap(trip, sentRequests)

            return (
              <TripCard
                key={trip.code || trip.id}
                trip={trip}
                onViewDetails={onViewDetails}
                onRequestJoin={onRequestJoin}
                currentUser={currentUser}
                userJoinedTrips={userJoinedTrips}
                sentRequests={sentRequests}
                overlapInfo={overlap}
                pendingOverlapInfo={pendingOverlap}
              />
            )
          })}
        </div>
      )}

    </div>
  )
}
