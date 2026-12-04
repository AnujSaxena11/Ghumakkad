import React from 'react'

/**
 * High-end Sandstone & Ivory Pulsing Skeleton Components for Ghumakkad
 * Matches brand aesthetics: #FDF0D5 sandstone cream, #EAE0CE pulsing bone, #C1121F crimson accents.
 */

// ─── 1. Single Trip Card Skeleton ───
export function TripCardSkeleton() {
  return (
    <div className="rounded-3xl bg-white/70 border border-[#C1121F]/10 overflow-hidden shadow-sm animate-pulse flex flex-col justify-between h-[390px]">
      <div className="h-48 bg-[#EAE0CE] w-full" />
      <div className="p-4 space-y-3 flex-1">
        <div className="h-5 bg-[#EAE0CE] rounded-md w-3/4" />
        <div className="h-3 bg-[#E4D9C5] rounded-md w-full" />
        <div className="h-3 bg-[#E4D9C5] rounded-md w-2/3" />
        <div className="h-8 bg-[#EAE0CE]/60 rounded-xl w-full mt-4" />
      </div>
      <div className="p-4 border-t border-[#EAE0CE] flex justify-between items-center">
        <div className="h-4 bg-[#E4D9C5] rounded w-1/3" />
        <div className="h-7 bg-[#C1121F]/20 rounded-full w-20" />
      </div>
    </div>
  )
}

// ─── 2. Responsive Grid of Trip Skeletons ───
export function TripGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <TripCardSkeleton key={i} />
      ))}
    </div>
  )
}

// ─── 3. Full Trip Details Page Skeleton ───
export function TripDetailsSkeleton() {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8 space-y-8 animate-pulse select-none">
      {/* Top Breadcrumb & Actions Bar Skeleton */}
      <div className="flex items-center justify-between">
        <div className="h-4 bg-[#EAE0CE] rounded-full w-48" />
        <div className="h-8 bg-[#EAE0CE] rounded-full w-32" />
      </div>

      {/* Hero Banner Skeleton */}
      <div className="relative h-[340px] sm:h-[420px] rounded-3xl bg-[#EAE0CE] overflow-hidden border border-[#C1121F]/15">
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 space-y-3">
          <div className="h-6 bg-white/40 rounded-full w-36" />
          <div className="h-10 bg-white/60 rounded-xl w-3/4 sm:w-1/2" />
          <div className="h-4 bg-white/40 rounded-full w-1/3" />
        </div>
      </div>

      {/* Navigation Pills Skeleton */}
      <div className="flex gap-2 border-b border-[#EAE0CE] pb-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-8 bg-[#EAE0CE] rounded-full w-24" />
        ))}
      </div>

      {/* Main Content Layout Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (Span 8) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Overview Card */}
          <div className="rounded-3xl bg-white/80 border border-[#C1121F]/10 p-6 space-y-4">
            <div className="h-6 bg-[#EAE0CE] rounded-md w-1/3" />
            <div className="space-y-2">
              <div className="h-3.5 bg-[#E4D9C5] rounded w-full" />
              <div className="h-3.5 bg-[#E4D9C5] rounded w-5/6" />
              <div className="h-3.5 bg-[#E4D9C5] rounded w-4/6" />
            </div>
            {/* Quick Stat Tiles */}
            <div className="grid grid-cols-3 gap-3 pt-3">
              <div className="h-16 bg-[#FDF0D5] rounded-2xl border border-[#EAE0CE]" />
              <div className="h-16 bg-[#FDF0D5] rounded-2xl border border-[#EAE0CE]" />
              <div className="h-16 bg-[#FDF0D5] rounded-2xl border border-[#EAE0CE]" />
            </div>
          </div>

          {/* Route & Elevation Skeleton */}
          <div className="rounded-3xl bg-white/80 border border-[#C1121F]/10 p-6 space-y-4">
            <div className="h-6 bg-[#EAE0CE] rounded-md w-1/4" />
            <div className="h-28 bg-[#FDF0D5] rounded-2xl border border-[#EAE0CE]" />
          </div>
        </div>

        {/* Right Column (Span 4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Host & Crew Box Skeleton */}
          <div className="rounded-3xl bg-white/80 border border-[#C1121F]/10 p-6 space-y-4">
            <div className="h-5 bg-[#EAE0CE] rounded-md w-1/2" />
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#EAE0CE]" />
              <div className="space-y-1.5 flex-1">
                <div className="h-4 bg-[#EAE0CE] rounded w-2/3" />
                <div className="h-3 bg-[#E4D9C5] rounded w-1/3" />
              </div>
            </div>
            <div className="h-10 bg-[#C1121F]/20 rounded-full w-full mt-4" />
          </div>

          {/* Roster Skeleton */}
          <div className="rounded-3xl bg-white/80 border border-[#C1121F]/10 p-6 space-y-3">
            <div className="h-5 bg-[#EAE0CE] rounded-md w-2/3" />
            <div className="space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#EAE0CE]" />
                  <div className="h-3.5 bg-[#EAE0CE] rounded w-1/2" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── 4. Chat Messages Stream Skeleton ───
export function ChatMessagesSkeleton() {
  return (
    <div className="space-y-4 p-4 animate-pulse select-none">
      {/* Received Message (Left) */}
      <div className="flex items-end gap-2.5 max-w-[75%]">
        <div className="w-8 h-8 rounded-full bg-[#EAE0CE] shrink-0" />
        <div className="space-y-1.5">
          <div className="h-2.5 bg-[#EAE0CE] rounded w-20" />
          <div className="p-3.5 rounded-2xl rounded-bl-xs bg-white border border-[#1A1816]/10 space-y-1.5 shadow-2xs">
            <div className="h-3.5 bg-[#EAE0CE] rounded w-44" />
            <div className="h-3.5 bg-[#EAE0CE] rounded w-32" />
          </div>
        </div>
      </div>

      {/* Sent Message (Right) */}
      <div className="flex items-end justify-end gap-2.5 ml-auto max-w-[75%]">
        <div className="space-y-1.5 items-end flex flex-col">
          <div className="h-2.5 bg-[#EAE0CE] rounded w-12" />
          <div className="p-3.5 rounded-2xl rounded-br-xs bg-[#C1121F]/25 border border-[#C1121F]/30 space-y-1.5 shadow-2xs">
            <div className="h-3.5 bg-[#C1121F]/30 rounded w-52" />
            <div className="h-3.5 bg-[#C1121F]/30 rounded w-28" />
          </div>
        </div>
      </div>

      {/* Received Message (Left) */}
      <div className="flex items-end gap-2.5 max-w-[75%]">
        <div className="w-8 h-8 rounded-full bg-[#EAE0CE] shrink-0" />
        <div className="space-y-1.5">
          <div className="h-2.5 bg-[#EAE0CE] rounded w-24" />
          <div className="p-3.5 rounded-2xl rounded-bl-xs bg-white border border-[#1A1816]/10 space-y-1.5 shadow-2xs">
            <div className="h-3.5 bg-[#EAE0CE] rounded w-60" />
          </div>
        </div>
      </div>
    </div>
  )
}
