import React from 'react'
import {
  MapPin,
  Calendar,
  Users,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  Clock3,
  BadgeAlert,
} from 'lucide-react'
import { isUserHostOfTrip } from '../../services/communityService'

export default function TripCard({
  trip,
  onViewDetails,
  onRequestJoin,
  currentUser,
  userJoinedTrips = [],
  sentRequests = [],
  overlapInfo = null,
  pendingOverlapInfo = null,
}) {
  const tripCode = (trip.code || trip.id || '').toUpperCase()

  // Host / Membership detection (strictly by userId / email, never display name)
  const hostName = (trip.hostName || trip.host || trip.organizer || 'Expedition Host').trim()
  const isCreator = isUserHostOfTrip(trip, currentUser)

  const isJoined = userJoinedTrips.some(
    (j) => [j.code, j.id].some((identifier) => String(identifier || '').toUpperCase() === tripCode)
  )

  const existingRequest = sentRequests.find(
    (r) =>
      String(r.tripId || '').toUpperCase() === tripCode ||
      String(r.tripCode || '').toUpperCase() === tripCode
  )
  const isPending = existingRequest?.status === 'pending'
  const isAccepted = existingRequest?.status === 'accepted' || isJoined
  const isDeclined = existingRequest?.status === 'declined' || existingRequest?.status === 'rejected'

  const spots = trip.spotsRemaining ?? trip.spotsLeft ?? 2
  const isFull = spots <= 0
  const isCompleted = trip.status === 'completed' || trip.isCompleted === true

  const routeString = typeof trip.route === 'string' ? trip.route : ''
  const routeStart = routeString.split(/→|➔|->/)[0]?.trim()
  const startLoc = trip.startingLocation || trip.startingPoint || trip.origin || routeStart || 'Starting point not provided'
  const destLoc = trip.destination || 'Destination to be confirmed'

  const currentMembersCount = typeof trip.memberCount === 'number'
    ? trip.memberCount
    : (Array.isArray(trip.members) ? trip.members.length : (typeof trip.members === 'number' ? trip.members : 3))

  return (
    <div
      onClick={() => onViewDetails(trip)}
      className="group bg-white rounded-3xl overflow-hidden border border-[#C1121F]/15 shadow-md hover:shadow-2xl hover:border-[#C1121F]/35 transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1.5"
    >
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#C1121F]">
              Community expedition
            </span>
            <span
              className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${
                isFull
                  ? 'bg-rose-100 text-rose-800'
                  : spots <= 2
                  ? 'bg-[#C1121F]/10 text-[#C1121F]'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isFull ? 'Full' : `${spots} spots left`}
            </span>
          </div>

          {/* Full Trip Title */}
          <h3 className="mb-1.5 font-brand font-black text-base sm:text-lg text-[#1A1816] group-hover:text-[#C1121F] transition-colors leading-snug">
            {trip.title}
          </h3>

          {/* Short Tagline / Description */}
          <p className="mb-4 text-xs text-[#1A1816]/70 line-clamp-2 leading-relaxed">
            {trip.tagline || trip.description || 'Authentic community-led adventure across pristine terrains.'}
          </p>

          <div className="mb-3 rounded-2xl border border-[#C1121F]/10 bg-gradient-to-r from-[#FFF9ED] to-[#FDF0D5]/70 p-3">
            <div className="mb-2 text-[9px] font-black uppercase tracking-[0.16em] text-[#C1121F]">
              Expedition route
            </div>
            <div className="flex items-center gap-2.5">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#C1121F]" />
                <span className="truncate text-xs font-bold text-[#1A1816]">{startLoc}</span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#C1121F]" />
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#C1121F]" />
                <span className="truncate text-xs font-extrabold text-[#1A1816]">{destLoc}</span>
              </div>
            </div>
          </div>

          {/* Key Metrics: Dates & Budget */}
          <div className="grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-[#FDF0D5]/60 border border-[#C1121F]/10 text-xs mb-3">
            <div className="flex items-center gap-1.5 text-[#1A1816]/80 truncate">
              <Calendar className="w-3.5 h-3.5 text-[#C1121F] shrink-0" />
              <span className="truncate font-semibold text-[11px]">{trip.dates || 'Upcoming'}</span>
            </div>
            <div className="flex items-center justify-end font-black text-[#1A1816] text-[11px]">
              <span className="text-[#C1121F] mr-1">Est.</span> {trip.cost || trip.budget || 'Shared'}
            </div>
          </div>

          {/* Host & Members */}
          <div className="flex items-center justify-between text-xs text-[#1A1816]/75 mb-3">
            <div className="flex items-center gap-2 truncate">
              <div className="w-6 h-6 rounded-full bg-[#C1121F] text-[#FDF0D5] font-black text-[11px] flex items-center justify-center shrink-0">
                {(hostName || 'H').charAt(0).toUpperCase()}
              </div>
              <span className="truncate text-[11px] font-medium">
                Host: <strong className="text-[#1A1816]">{hostName}</strong>
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-bold text-[#1A1816]/65 shrink-0">
              <Users className="w-3 h-3 text-[#C1121F]" />
              <span>{currentMembersCount}/{trip.maxPeople || 6}</span>
            </div>
          </div>

          {/* Overlap Status Feedback Warning */}
          {overlapInfo?.hasOverlap && !isCreator && !isAccepted && (
            <div className="mb-3 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-600/25 flex items-start gap-1.5 text-[10.5px] text-amber-900 leading-tight">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Date Conflict:</strong> Overlaps with joined trip.
              </span>
            </div>
          )}
        </div>

        {/* ─── CARD FOOTER ACTION (BIG & CENTERED JOIN BUTTON) ─── */}
        <div className="pt-3 border-t border-[#1A1816]/10 flex items-center justify-center mt-auto">
          {isCreator ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onViewDetails(trip)
              }}
              className="w-full py-2.5 rounded-full bg-[#1A1816]/10 hover:bg-[#1A1816]/15 text-[#1A1816] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <span>You&apos;re Host</span>
            </button>
          ) : isAccepted ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onViewDetails(trip)
              }}
              className="w-full py-2.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/20 text-emerald-800 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Joined</span>
            </button>
          ) : isPending ? (
            <span className="w-full py-2.5 rounded-full bg-[#F5B82E]/20 text-[#1A1816] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5">
              <Clock3 className="w-3.5 h-3.5 text-[#C1121F]" />
              <span>Pending Review</span>
            </span>
          ) : overlapInfo?.hasOverlap ? (
            <button
              type="button"
              disabled
              title={overlapInfo.message}
              className="w-full py-2.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs uppercase tracking-wider opacity-80 cursor-not-allowed flex items-center justify-center gap-1.5"
            >
              <BadgeAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>Date Conflict</span>
            </button>
          ) : isFull ? (
            <span className="w-full py-2.5 rounded-full bg-stone-200 text-stone-600 font-bold text-xs uppercase tracking-wider flex items-center justify-center">
              Expedition Full
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onViewDetails(trip)
              }}
              className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#C1121F] to-[#780000] hover:from-[#9E1B32] hover:to-[#600000] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm transition-all hover:scale-[1.02] active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>Join</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
