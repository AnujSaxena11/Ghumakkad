import React, { useEffect, useState } from 'react'
import {
  Compass,
  CheckCircle2,
  XCircle,
  Clock3,
  Users,
  MapPin,
  Calendar,
  Trash2,
  ArrowRight,
  ShieldCheck,
  Send,
  AlertCircle,
  LogOut,
  Sparkles,
  MessageSquare,
} from 'lucide-react'
import { chatSocketService } from '../../services/chatSocketService'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

export default function MyTripsManager({
  createdTrips = [],
  joinedTrips = [],
  sentRequests = [],
  incomingRequests = [],
  onCancelSentRequest,
  onLeaveTrip,
  onAcceptApplicant,
  onRejectApplicant,
  onViewTripDetails,
  onCreateNewTrip,
  onOpenInquiryChat,
  onOpenHostChat,
  section = 'joined',
  onSectionChange,
}) {
  const [internalSubTab, setInternalSubTab] = useState(section || 'joined')
  const subTab = section || internalSubTab
  const setSubTab = onSectionChange || setInternalSubTab

  const [sentFilter, setSentFilter] = useState('all') // 'all' | 'pending' | 'declined' | 'accepted'
  const [publicInquiriesByTrip, setPublicInquiriesByTrip] = useState({})

  useEffect(() => {
    let cancelled = false
    const hostedTrips = createdTrips.filter((trip) => /^\d+$/.test(String(trip.id || '')))
    const loadTripInquiries = async (trip) => {
      try {
        const token = localStorage.getItem('ghummakad_token')
        const response = await fetch(`${API_BASE_URL}/chat/${trip.id}/public-inquiries`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: 'include',
        })
        if (!response.ok) return null
        const data = await response.json()
        return [String(trip.id), Array.isArray(data.conversations) ? data.conversations : []]
      } catch {
        return null
      }
    }

    const loadAllInquiries = async () => {
      const entries = await Promise.all(hostedTrips.map(loadTripInquiries))
      if (!cancelled) {
        setPublicInquiriesByTrip(Object.fromEntries(entries.filter(Boolean)))
      }
    }

    const refreshInquiries = () => loadAllInquiries()
    loadAllInquiries()
    window.addEventListener('focus', refreshInquiries)
    window.addEventListener('ghummakad-request-update', refreshInquiries)
    const unsubscribe = chatSocketService.subscribe('publicTripInquiryMessage', (message) => {
      const trip = hostedTrips.find((item) => Number(item.id) === Number(message?.tripId))
      if (!trip) return
      loadTripInquiries(trip).then((entry) => {
        if (entry && !cancelled) {
          setPublicInquiriesByTrip((previous) => ({ ...previous, [entry[0]]: entry[1] }))
        }
      })
    })

    return () => {
      cancelled = true
      window.removeEventListener('focus', refreshInquiries)
      window.removeEventListener('ghummakad-request-update', refreshInquiries)
      unsubscribe()
    }
  }, [createdTrips])

  const filteredSent = sentRequests.filter((r) => {
    if (sentFilter === 'all') return true
    if (sentFilter === 'pending') return r.status === 'pending'
    if (sentFilter === 'declined') return r.status === 'declined' || r.status === 'rejected'
    if (sentFilter === 'accepted') return r.status === 'accepted'
    return true
  })

  const pendingSentCount = sentRequests.filter((r) => r.status === 'pending').length

  return (
    <div className="w-full space-y-6">
      {/* ═════════════════════════════════════════════════════════════════
          TAB 1: TRIPS CREATED & INCOMING APPLICANT REQUEST MANAGEMENT
         ═════════════════════════════════════════════════════════════════ */}
      {(subTab === 'created' || subTab === 'hosted') && (
        <div className="space-y-6">
          {createdTrips.length === 0 ? (
            <div className="min-h-[280px] flex flex-col items-center justify-center text-center p-8 bg-white/70 backdrop-blur-md rounded-3xl border border-[#C1121F]/20 max-w-md mx-auto shadow-sm">
              <Compass className="w-12 h-12 text-[#C1121F] mb-3 stroke-[1.8]" />
              <h3 className="font-brand font-black text-lg text-[#1A1816] mb-1">
                You haven't published any trips yet
              </h3>
              <p className="text-xs text-[#1A1816]/70 mb-4">
                Share your itinerary, set travel dates, and welcome fellow travelers to your expedition crew.
              </p>
              <button
                type="button"
                onClick={onCreateNewTrip}
                className="px-5 py-2.5 rounded-full bg-[#C1121F] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                Publish Your First Trip
              </button>
            </div>
          ) : (
            createdTrips.map((trip) => {
              const tripRequests = incomingRequests.filter(
                (r) => String(r.tripCode || '').toUpperCase() === String(trip.code || trip.id || '').toUpperCase()
              )
              const pendingTripRequests = tripRequests.filter((request) => request.status === 'pending')
              const spots = trip.spotsRemaining ?? trip.spotsLeft ?? 2
              const tripInquiries = publicInquiriesByTrip[String(trip.id)] || []

              return (
                <div
                  key={trip.code || trip.id}
                  className="bg-white rounded-3xl p-5 sm:p-6 border border-[#C1121F]/20 shadow-md space-y-4"
                >
                  {/* Trip Header Banner */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1A1816]/10">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded-md bg-[#C1121F]/10 text-[#C1121F] font-mono text-[10px] font-bold">
                          #{trip.code || trip.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[10px] font-bold">
                          {trip.category || 'High Altitude'}
                        </span>
                        <span className="text-xs text-emerald-700 font-bold">
                          • {spots} spots open
                        </span>
                      </div>
                      <h3
                        onClick={() => onViewTripDetails(trip)}
                        className="font-brand font-black text-lg text-[#1A1816] hover:text-[#C1121F] cursor-pointer transition-colors"
                      >
                        {trip.title}
                      </h3>
                      <p className="text-xs text-[#1A1816]/65 flex items-center gap-2 mt-0.5 font-medium">
                        <MapPin className="w-3 h-3 text-[#C1121F]" />
                        <span>{trip.destination}</span>
                        <span>•</span>
                        <Calendar className="w-3 h-3 text-[#C1121F]" />
                        <span>{trip.dates}</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewTripDetails(trip)}
                      className="self-start sm:self-center px-4 py-2 rounded-full bg-[#FAF0DC] hover:bg-[#F5E7CE] text-[#1A1816] font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <span>View Trip Hub</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#C1121F]" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl bg-[#FDF0D5]/45 p-3">
                    <span className="text-xs font-bold text-[#1A1816]">
                      Join requests: {pendingTripRequests.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewTripDetails(trip)}
                      className="text-xs font-bold text-[#C1121F] hover:underline"
                    >
                      Review in Trip Hub
                    </button>
                  </div>

                  {pendingTripRequests.length > 0 && (
                    <div className="space-y-3">
                      {pendingTripRequests.map((request) => (
                        <div key={request.id} className="flex flex-col gap-3 rounded-xl border border-[#C1121F]/15 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#1A1816]">
                              {request.applicantName || request.name || 'Explorer'}
                            </p>
                            {request.applicantEmail && (
                              <p className="mt-0.5 text-xs text-[#1A1816]/60">{request.applicantEmail}</p>
                            )}
                            {request.message && (
                              <p className="mt-1 text-xs text-[#1A1816]/70">{request.message}</p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onRejectApplicant?.(trip.code || trip.id, request.id, request.applicantUserId || request.userId)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
                              aria-label={`Reject request from ${request.applicantName || request.name || 'Explorer'}`}
                            >
                              <XCircle className="h-4 w-4" />
                              <span>Reject</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onAcceptApplicant?.(trip.code || trip.id, request.id, request.applicantName || request.name || 'Explorer')}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#C1121F] px-3 py-2 text-xs font-bold text-white hover:bg-[#9E1B32]"
                              aria-label={`Accept request from ${request.applicantName || request.name || 'Explorer'}`}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Accept</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-3 border-t border-[#1A1816]/10 pt-4">
                    <h4 className="text-xs font-bold text-[#1A1816] uppercase tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-[#C1121F]" />
                      <span>Direct Inquiries ({tripInquiries.length})</span>
                    </h4>
                    {tripInquiries.length === 0 ? (
                      <div className="p-4 rounded-2xl bg-[#FDF0D5]/40 text-center text-xs text-[#1A1816]/60">
                        No direct inquiries for this expedition.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {tripInquiries.map((inquiry) => {
                          const visitor = inquiry.visitor || {}
                          const lastMessage = inquiry.messages?.[0]
                          return (
                            <button
                              key={inquiry.id}
                              type="button"
                              onClick={() => onOpenInquiryChat?.(trip, {
                                senderId: inquiry.visitorId,
                                userId: inquiry.visitorId,
                                name: visitor.name || 'Explorer',
                                email: visitor.email || '',
                                message: lastMessage?.message || '',
                                isJoinRequest: false,
                              })}
                              className="text-left p-3.5 rounded-2xl border border-[#C1121F]/20 bg-white hover:bg-[#FAF0DC]/60 transition-colors cursor-pointer"
                            >
                              <span className="flex items-center justify-between gap-3">
                                <span className="font-bold text-xs text-[#1A1816]">{visitor.name || 'Explorer'}</span>
                                <span className="text-[10px] text-[#1A1816]/50">Open conversation</span>
                              </span>
                              <span className="block mt-1 text-xs text-[#1A1816]/70 truncate">
                                {lastMessage?.message || 'No messages yet'}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════
          TAB 2: TRIPS JOINED (CONFIRMED MEMBERSHIPS)
         ═════════════════════════════════════════════════════════════════ */}
      {subTab === 'joined' && (
        <div className="space-y-4">
          {joinedTrips.length === 0 ? (
            <div className="min-h-[260px] flex flex-col items-center justify-center text-center p-8 bg-white/70 backdrop-blur-md rounded-3xl border border-[#C1121F]/20 max-w-md mx-auto shadow-sm">
              <CheckCircle2 className="w-12 h-12 text-[#C1121F] mb-3 stroke-[1.8]" />
              <h3 className="font-brand font-black text-lg text-[#1A1816] mb-1">
                No joined expeditions yet
              </h3>
              <p className="text-xs text-[#1A1816]/70 mb-4">
                Discover active upcoming trips on the community board and request to join the crew.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {joinedTrips.map((trip) => (
                <div
                  key={trip.code || trip.id}
                  className="bg-white rounded-3xl p-5 border border-emerald-500/25 shadow-md flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-black uppercase tracking-wider border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Confirmed Member</span>
                      </span>
                      <span className="font-mono text-[10px] font-bold text-[#C1121F]">
                        #{trip.code || trip.id}
                      </span>
                    </div>

                    <h4 className="font-brand font-black text-base text-[#1A1816] mb-1">
                      {trip.title}
                    </h4>

                    <p className="text-xs text-[#1A1816]/70 flex items-center gap-2 mb-2 font-medium">
                      <MapPin className="w-3 h-3 text-[#C1121F]" />
                      <span>{trip.destination}</span>
                      <span>•</span>
                      <Calendar className="w-3 h-3 text-[#C1121F]" />
                      <span>{trip.dates}</span>
                    </p>

                    <p className="text-xs text-[#1A1816]/80 line-clamp-2 leading-relaxed mb-4">
                      {trip.description || 'Confirmed upcoming adventure with the team.'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#1A1816]/10 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onViewTripDetails(trip)}
                      className="text-xs font-bold text-[#C1121F] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Trip Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onLeaveTrip(trip)}
                      className="px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>Leave Trip</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════
          TAB 3: REQUESTS SENT
         ═════════════════════════════════════════════════════════════════ */}
      {(subTab === 'sent' || subTab === 'pending') && (
        <div className="space-y-4">
          {/* Status Filter Sub-bar */}
          <div className="flex items-center gap-2 text-xs">
            {['all', 'pending', 'declined', 'accepted'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSentFilter(st)}
                className={`px-3 py-1.5 rounded-full font-bold uppercase text-[10px] tracking-wider transition-all cursor-pointer ${
                  sentFilter === st
                    ? 'bg-[#C1121F] text-[#FDF0D5]'
                    : 'bg-white text-[#1A1816]/70 hover:bg-[#FDF0D5]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {filteredSent.length === 0 ? (
            <div className="min-h-[220px] flex flex-col items-center justify-center text-center p-8 bg-white/70 backdrop-blur-md rounded-3xl border border-[#C1121F]/20 max-w-md mx-auto shadow-sm">
              <Clock3 className="w-10 h-10 text-[#C1121F] mb-2 stroke-[1.8]" />
              <h4 className="font-brand font-black text-base text-[#1A1816] mb-1">
                No requests found
              </h4>
              <p className="text-xs text-[#1A1816]/70">
                You haven't sent any requests matching the selected status.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredSent.map((req) => {
                const isPending = req.status === 'pending'
                const isAccepted = req.status === 'accepted'
                const isDeclined = req.status === 'declined' || req.status === 'rejected'
                const isCancelled = req.status === 'cancelled'

                return (
                  <div
                    key={req.id}
                    className="p-4 rounded-3xl bg-white border border-[#C1121F]/15 shadow-sm flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] font-bold text-[#C1121F]">
                          #{req.tripCode}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            isAccepted
                              ? 'bg-emerald-100 text-emerald-800'
                              : isPending
                              ? 'bg-[#F5B82E]/25 text-[#1A1816]'
                              : isCancelled
                              ? 'bg-stone-100 text-stone-600'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>

                      <h4 className="font-brand font-black text-sm text-[#1A1816]">
                        {req.tripTitle}
                      </h4>
                      <p className="text-[11px] text-[#1A1816]/65 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#C1121F]" />
                        <span>{req.destination}</span>
                        <span>•</span>
                        <span>Host: <strong>{req.hostName}</strong></span>
                      </p>

                      <p className="text-xs text-[#1A1816]/75 mt-2 italic bg-[#FDF0D5]/40 p-2.5 rounded-xl border border-[#C1121F]/10">
                        “{req.message}”
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="pt-2 border-t border-[#1A1816]/10 flex items-center justify-between">
                      <span className="text-[10px] text-[#1A1816]/50 font-mono">
                        Sent {req.time || 'Recently'}
                      </span>

                      <div className="flex items-center gap-2">
                        {isAccepted ? (
                          <button
                            type="button"
                            onClick={() =>
                              onViewTripDetails({
                                code: req.tripCode,
                                id: req.tripId || req.tripCode,
                                title: req.tripTitle,
                              })
                            }
                            className="px-3.5 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-2xs"
                          >
                            <span>Open Trip Workspace</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        ) : (
                          <>
                            {isPending && onOpenHostChat && (
                              <button
                                type="button"
                                onClick={() => onOpenHostChat(req)}
                                className="px-3 py-1 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 active:scale-95 shadow-2xs"
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>Chat with Host</span>
                              </button>
                            )}
                            {isPending && (
                              <button
                                type="button"
                                onClick={() => onCancelSentRequest(req.tripCode, req.id)}
                                className="px-3 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs cursor-pointer transition-colors"
                              >
                                Cancel Request
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
