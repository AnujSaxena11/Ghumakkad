import React from 'react'
import {
  X,
  MapPin,
  Calendar,
  Clock,
  Users,
  ShieldAlert,
  ShieldCheck,
  Send,
  MessageSquare,
  CheckCircle2,
  Clock3,
  BadgeAlert,
  Sparkles,
  Luggage,
  Compass,
  AlertTriangle,
} from 'lucide-react'
import { checkDateOverlap, checkPendingOverlap, isUserHostOfTrip, parseTripDates } from '../../services/communityService'

export default function TripDetailsModal({
  trip,
  onClose,
  onRequestJoin,
  onCancelRequest,
  onContactHost,
  currentUser,
  userJoinedTrips = [],
  sentRequests = [],
}) {
  if (!trip) return null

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
  const parsedDates = parseTripDates(trip)
  const dateDurationDays = parsedDates?.isValid
    ? Math.round((parsedDates.end - parsedDates.start) / 86400000) + 1
    : null
  const durationDays = Number(trip.totalDays || trip.durationDays) || dateDurationDays
  const durationLabel = durationDays > 0
    ? `${durationDays} ${durationDays === 1 ? 'Day' : 'Days'}`
    : trip.duration || 'Not specified'

  // Date Overlap Validation
  const overlap = checkDateOverlap(trip, userJoinedTrips)
  const pendingOverlap = checkPendingOverlap(trip, sentRequests)

  const routeString = typeof trip.route === 'string' ? trip.route : ''
  const routeStart = routeString.split(/→|➔|->/)[0]?.trim()
  const startLoc = trip.startingLocation || trip.startingPoint || trip.origin || routeStart || 'Starting point not provided'
  const destLoc = trip.destination || 'Scenic Trails'

  // Participants list - safely guaranteed to be a valid Array
  const members = React.useMemo(() => {
    if (Array.isArray(trip?.members)) return trip.members
    const memberCount = typeof trip?.members === 'number'
      ? trip.members
      : (typeof trip?.memberCount === 'number' ? trip.memberCount : 3)
    const fallback = [
      { name: hostName, role: 'Lead Host', avatar: (hostName || 'H').charAt(0).toUpperCase() },
      { name: 'Priya Sharma', role: 'Navigator', avatar: 'P' },
      { name: 'Rohan Kapoor', role: 'Photographer', avatar: 'R' },
      { name: 'Aditi Joshi', role: 'Explorer', avatar: 'A' },
      { name: 'Kabir Malhotra', role: 'Explorer', avatar: 'K' },
    ]
    return fallback.slice(0, Math.max(1, memberCount))
  }, [trip, hostName])

  // Logistics & Things to Know
  const meetingPoint = trip.meetingPoint || routeStart || 'Designated meeting point to be confirmed'
  const transport = trip.transport || '4x4 High-Clearance Expedition Vehicle / Shared Group Transit'
  const stay = trip.stay || trip.accommodation || 'Handpicked Alpine Homestays & Wilderness Campsites'
  const requirements = trip.requirements || 'Standard high-altitude fitness, cold-weather layers, sturdy trekking boots, and government photo ID.'

  const activities = Array.isArray(trip.activities)
    ? trip.activities
    : Array.isArray(trip.highlights)
    ? trip.highlights
    : typeof trip.activities === 'string'
    ? trip.activities.split(',').map((s) => s.trim()).filter(Boolean)
    : [
        'Alpine Loop Trekking',
        'High Mountain Passes Exploration',
        'Cultural Monastery Visits',
        'Night Sky Astrophotography',
      ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-3xl overflow-hidden border border-[#C1121F]/25 shadow-2xl relative flex flex-col max-h-[92vh] bg-white animate-in zoom-in-95 duration-200 text-[#1A1816]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative shrink-0 border-b border-[#C1121F]/10 bg-gradient-to-br from-[#FFF9ED] via-[#FDF0D5] to-[#F5E5C9] px-5 pb-5 pt-5 sm:px-7 sm:pb-6">
          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-[#1A1816] hover:bg-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#C1121F] text-[#FDF0D5] font-black text-[10px] uppercase tracking-wider shadow-sm">
              {trip.category || 'High Altitude'}
            </span>
          </div>
          <div className="mt-4 space-y-2 pr-8">
            <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-[#C1121F]">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{startLoc} → {destLoc}</span>
            </div>
            <h2 className="font-brand font-black text-2xl sm:text-3xl text-[#1A1816] line-clamp-2">
              {trip.title}
            </h2>
          </div>
        </div>

        {/* ─── SCROLLABLE DETAILS CONTENT ─── */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-6 flex-1 text-xs sm:text-sm">
          
          {/* ─── CRITICAL BUSINESS RULE: DATE CONFLICT STATUS BANNER ─── */}
          {overlap.hasOverlap && !isCreator && !isAccepted && (
            <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-950 flex items-start gap-3 shadow-xs">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-black text-rose-900 text-xs sm:text-sm">
                  Overlapping Trip Commitment Detected
                </p>
                <p className="text-xs text-rose-800 leading-relaxed">
                  {overlap.message}
                </p>
                <p className="text-[11px] text-rose-700 italic">
                  Ghumakkad policy: A user can never be an accepted participant in two overlapping trips. Joining is disabled for this expedition.
                </p>
              </div>
            </div>
          )}

          {/* Pending Overlap Advisory Notice */}
          {pendingOverlap.hasPendingOverlap && !overlap.hasOverlap && !isCreator && !isAccepted && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <strong>Pending Overlap Advisory:</strong> {pendingOverlap.message}
              </div>
            </div>
          )}

          {/* ─── ACTION BAR (ABOVE TRAVEL WINDOW) ─── */}
          <div className="p-3.5 sm:p-4 rounded-2xl border border-[#C1121F]/15 bg-white/90 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onContactHost(trip)}
                className="px-4 py-2 rounded-full bg-white hover:bg-[#FAF0DC] border border-[#1A1816]/20 font-bold text-xs text-[#1A1816] flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#C1121F]" />
                <span>Contact Host</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Contextual Status / Action */}
              {isCreator ? (
                <span className="px-4 py-2 rounded-full bg-[#1A1816]/10 text-[#1A1816] font-bold text-xs">
                  You are Host & Creator
                </span>
              ) : isAccepted ? (
                <span className="px-4 py-2 rounded-full bg-emerald-500/15 text-emerald-800 font-bold text-xs flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Confirmed Crew Member</span>
                </span>
              ) : isPending ? (
                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-2 rounded-full bg-[#F5B82E]/20 text-[#1A1816] font-bold text-xs flex items-center gap-1.5">
                    <Clock3 className="w-4 h-4 text-[#C1121F]" />
                    <span>Request Pending Review</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onCancelRequest(tripCode, existingRequest?.id)}
                    className="px-3 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs cursor-pointer transition-colors"
                  >
                    Cancel Request
                  </button>
                </div>
              ) : overlap.hasOverlap ? (
                <button
                  type="button"
                  disabled
                  title={overlap.message}
                  className="px-5 py-2 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs opacity-75 cursor-not-allowed flex items-center gap-1.5"
                >
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span>Overlap Conflict</span>
                </button>
              ) : isFull ? (
                <span className="px-4 py-2 rounded-full bg-stone-200 text-stone-600 font-bold text-xs">
                  Expedition Full
                </span>
              ) : isCompleted ? (
                <span className="px-4 py-2 rounded-full bg-stone-200 text-stone-600 font-bold text-xs">
                  Expedition Concluded
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onRequestJoin(trip)
                  }}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#C1121F] to-[#780000] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Request to Join Crew</span>
                </button>
              )}
            </div>
          </div>

          {/* ─── OVERVIEW METRICS STRIP ─── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-[#FDF0D5]/70 border border-[#C1121F]/15">
            <div>
              <p className="text-[10px] text-[#1A1816]/60 font-bold uppercase tracking-wider">Travel Window</p>
              <p className="font-black text-[#1A1816] text-xs mt-0.5">{trip.dates || 'Upcoming'}</p>
            </div>
            <div>
              <p className="text-[10px] text-[#1A1816]/60 font-bold uppercase tracking-wider">Duration</p>
              <p className="font-black text-[#1A1816] text-xs mt-0.5">{durationLabel}</p>
            </div>
            <div>
              <p className="text-[10px] text-[#1A1816]/60 font-bold uppercase tracking-wider">Est. Budget / Person</p>
              <p className="font-black text-[#C1121F] text-xs mt-0.5">{trip.cost || trip.budget || 'Shared'}</p>
            </div>
            <div>
              <p className="text-[10px] text-[#1A1816]/60 font-bold uppercase tracking-wider">Availability</p>
              <p className="font-black text-[#1A1816] text-xs mt-0.5">
                {isFull ? 'At Full Capacity' : `${spots} Open Spots`}
              </p>
            </div>
          </div>

          {/* ─── TRIP DESCRIPTION ─── */}
          <div className="space-y-2">
            <h3 className="font-brand font-black text-base text-[#1A1816]">
              About This Expedition
            </h3>
            <p className="text-xs text-[#1A1816]/80 leading-relaxed">
              {trip.description || trip.tagline || 'Experience an authentic, shared adventure with fellow travelers. This expedition emphasizes responsible travel, cultural immersion, and camaraderie around the campfire.'}
            </p>
          </div>

          {/* ─── PARTICIPANTS & HOST ─── */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-brand font-black text-base text-[#1A1816]">
                Crew & Participants ({Array.isArray(members) ? members.length : 1}/{trip.maxPeople || 6})
              </h3>
              <span className="text-xs font-semibold text-[#1A1816]/60">
                {spots > 0 ? `${spots} spots remaining` : 'Trip Full'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {Array.isArray(members) && members.map((member, idx) => {
                const isLeader =
                  idx === 0 ||
                  Boolean(member?.isCreator) ||
                  Boolean(member?.role && /host|creator|leader/i.test(member.role)) ||
                  (trip?.hostName && member?.name === trip.hostName)
                return (
                  <div
                    key={idx}
                    className="p-2.5 rounded-2xl bg-[#FFFDF8] border border-[#C1121F]/15 flex items-center gap-2.5 shadow-2xs"
                  >
                    <div className="w-8 h-8 rounded-full bg-[#C1121F] text-[#FDF0D5] font-black text-xs flex items-center justify-center shrink-0">
                      {(member.name || 'M').charAt(0).toUpperCase()}
                    </div>
                    <div className="truncate">
                      <p className="font-bold text-xs text-[#1A1816] truncate">
                        {(() => {
                          const rawName = (member?.name || 'Explorer').trim()
                          const nLower = rawName.toLowerCase()
                          const myName = (currentUser?.name || '').trim()
                          const isSelf =
                            Boolean(member?.isSelf) ||
                            nLower === 'you' ||
                            nLower === 'you (host)' ||
                            (myName && nLower === myName.toLowerCase())
                          const baseName =
                            nLower === 'you' || nLower === 'you (host)'
                              ? myName || 'Explorer'
                              : rawName
                          return isSelf ? `${baseName} (You)` : baseName
                        })()}
                      </p>
                      {isLeader && (
                        <p className="text-[10px] text-[#C1121F] font-bold uppercase tracking-wider">Leader</p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
