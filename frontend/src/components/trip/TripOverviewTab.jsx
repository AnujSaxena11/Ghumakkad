import React, { useEffect, useState } from 'react'
import {
  MapPin,
  Calendar,
  Clock,
  Mountain,
  Navigation,
  MessageSquare,
  UserPlus,
  DollarSign,
  ChevronRight,
  Sparkles,
  Users,
  Crown,
  Receipt,
  Camera,
  CheckCircle2,
  LogOut,
} from 'lucide-react'
import { chatSocketService } from '../../services/chatSocketService'

export default function TripOverviewTab({
  trip,
  isHost,
  joinStatus,
  handleOpenHostChat,
  handleSendJoinRequest,
  handleLeaveCurrentTrip,
  setActiveTab,
  activeCrew,
  itineraryStages,
  perPersonCost,
  totalExpenseCost,
  crewCount,
  isEqualSplit,
  setIsEqualSplit,
  photos,
}) {
  const [, setPresenceTick] = useState(0)
  const currentUser = (() => {
    try {
      const saved = localStorage.getItem('ghummakad_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })()
  const routeString = typeof trip.route === 'string' ? trip.route : ''
  const [routeStart = '', routeDestination = ''] = routeString.split(/→|➔|->/).map((part) => part.trim())
  const startingLocation =
    trip.startingLocation || trip.startingPoint || trip.origin || routeStart || 'Starting point not provided'
  const destination =
    trip.destination || trip.city || routeDestination || 'Destination to be confirmed'
  const route = trip.startingLocation || trip.startingPoint || trip.origin
    ? `${startingLocation} → ${destination}`
    : routeString || `${startingLocation} → ${destination}`

  useEffect(() => {
    chatSocketService.fetchPresence()
    const unsub = chatSocketService.subscribe('presenceUpdate', () => {
      setPresenceTick((t) => t + 1)
    })
    return unsub
  }, [])

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* BENTO GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* TOP ROW - BOX 1: TRIP SUMMARY (8 COLS) */}
        <div
          onClick={() => setActiveTab('budget')}
          className="lg:col-span-8 relative rounded-3xl overflow-hidden border border-[#C1121F]/15 bg-gradient-to-br from-white via-[#FFF9ED] to-[#F5E5C9] text-[#1A1816] p-5 sm:p-6 shadow-xl hover:border-[#C1121F]/35 transition-all duration-300 flex flex-col justify-between min-h-[380px] cursor-pointer group"
        >
          <div className="relative z-10 flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-white/85 border border-[#C1121F]/10 text-xs font-bold text-[#1A1816] flex items-center gap-1.5 shadow-2xs">
              <MapPin className="w-3.5 h-3.5 text-[#C1121F]" />
              <span>{destination}</span>
            </span>
            <span className="px-3 py-1 rounded-full bg-white/85 border border-[#C1121F]/10 text-xs font-mono font-medium text-[#1A1816]/85 flex items-center gap-1.5 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-[#C1121F]" />
              <span>{trip.dates}</span>
            </span>
            <span className="px-3 py-1 rounded-full bg-white/85 border border-[#C1121F]/10 text-xs font-mono font-bold text-[#1A1816] flex items-center gap-1.5 shadow-2xs">
              <Clock className="w-3.5 h-3.5 text-[#C1121F]" />
              <span>{trip.duration}</span>
            </span>
            <span className="px-3 py-1 rounded-full bg-white/85 border border-[#C1121F]/10 text-xs font-mono text-[#1A1816]/85 flex items-center gap-1.5 shadow-2xs">
              <Mountain className="w-3.5 h-3.5 text-amber-600" />
              <span>{trip.altitude || '4,551 m'}</span>
            </span>
          </div>

          <div className="relative z-10 my-4 space-y-2">
            <h1 className="text-2xl sm:text-3xl font-brand font-black text-[#1A1816] tracking-tight leading-tight group-hover:text-[#C1121F] transition-colors">
              {trip.title}
            </h1>
            <div className="inline-flex max-w-full items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#FDF0D5] border border-[#C1121F]/10 text-xs font-bold text-[#1A1816]">
              <Navigation className="w-3.5 h-3.5 text-[#C1121F] shrink-0" />
              <span className="truncate">{route}</span>
            </div>
            <p className="text-xs text-[#1A1816]/70 line-clamp-2 max-w-xl">
              {trip.description || 'Embark on an unforgettable Himalayan expedition across high-altitude mountain passes, serene valleys, and historic trails.'}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1A1816]/10">
            {joinStatus !== 'accepted' && !isHost ? (
              <div className="flex items-center gap-2">
                {joinStatus === 'pending' ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleOpenHostChat()
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C1121F] text-white font-bold text-xs shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Under Review • Chat Host</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleSendJoinRequest()
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#C1121F] to-[#780000] text-white font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Request to Join</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setActiveTab('budget')
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-white font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>Open Budget Planner</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                {joinStatus === 'accepted' && !isHost && handleLeaveCurrentTrip && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleLeaveCurrentTrip()
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-rose-50 text-[#1A1816] font-bold text-xs border border-[#C1121F]/20 transition-all cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Leave Trip</span>
                  </button>
                )}
              </div>
            )}

            <span className="text-[11px] font-mono text-[#1A1816]/60 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F5B82E]" />
              <span>Verified Expedition • Click for Budget Planner</span>
            </span>
          </div>
        </div>

        {/* TOP ROW - BOX 2: CREW ROSTER & CHAT HUB (4 COLS) */}
        <div
          onClick={() => setActiveTab('chat')}
          className="lg:col-span-4 rounded-3xl border border-white/10 bg-[#1A1816] text-[#FDF0D5] p-5 shadow-xl hover:border-[#C1121F]/40 transition-all duration-300 flex flex-col justify-between min-h-[380px] cursor-pointer group"
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#C1121F]" />
                <span>Expedition Crew</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#C1121F]/20 text-[#C1121F] text-[11px] font-bold border border-[#C1121F]/30">
                {activeCrew.length} Confirmed
              </span>
            </div>

            <div className="space-y-2">
              {(() => {
                const crewList = [...(activeCrew || [])].sort((a, b) => {
                  const aHost = Boolean(a?.isHost || a?.isCreator || (a?.role && /host|creator|leader/i.test(a.role)))
                  const bHost = Boolean(b?.isHost || b?.isCreator || (b?.role && /host|creator|leader/i.test(b.role)))
                  return Number(bHost) - Number(aHost)
                })
                const hasExplicitHost = crewList.some(
                  (c) => Boolean(c?.isHost || c?.isCreator || (c?.role && /host|creator|leader/i.test(c.role)))
                )
                return crewList.slice(0, 4).map((m, idx) => {
                const isLeader =
                  Boolean(m?.isHost) ||
                  Boolean(m?.isCreator) ||
                  Boolean(m?.role && /host|creator|leader/i.test(m.role)) ||
                  (!hasExplicitHost && idx === 0)
                const isHighlighted = isLeader || (m?.name && m.name.includes('You'))
                return (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-2xl flex items-center justify-between transition-all ${
                      isHighlighted
                        ? 'bg-white/15 border border-white/20 text-white shadow-xs'
                        : 'bg-white/5 hover:bg-white/10 border border-white/5 text-white/90'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#C1121F] text-[#FDF0D5] font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                        {m.avatar || (m.name ? m.name.charAt(0).toUpperCase() : 'E')}
                      </div>
                      <div className="truncate">
                        <p className="font-bold text-xs truncate flex items-center gap-1">
                          <span>
                            {(() => {
                              const rawName = (m?.name || 'Explorer').trim()
                              const nLower = rawName.toLowerCase()
                              const myName = (currentUser?.name || '').trim()
                              const isSelf =
                                Boolean(m?.isSelf) ||
                                nLower === 'you' ||
                                nLower === 'you (host)' ||
                                (myName && nLower === myName.toLowerCase())
                              const baseName =
                                nLower === 'you' || nLower === 'you (host)'
                                  ? myName || 'Explorer'
                                  : rawName
                              return isSelf ? `${baseName} (You)` : baseName
                            })()}
                          </span>
                          {isLeader && <Crown className="w-3 h-3 text-[#F5B82E] shrink-0" />}
                        </p>
                        {isLeader && (
                          <p className="text-[10px] text-[#F5B82E] font-bold uppercase tracking-wider truncate">
                            Leader
                          </p>
                        )}
                      </div>
                    </div>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        chatSocketService.isMemberOnline(m, currentUser)
                          ? 'bg-emerald-400 shadow-[0_0_8px_#34D399]'
                          : 'bg-white/25'
                      }`}
                      title={chatSocketService.isMemberOnline(m, currentUser) ? 'Online' : 'Offline'}
                    />
                  </div>
                )
              })
              })()}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setActiveTab('chat')
              }}
              className="w-full py-2.5 px-4 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-xs flex items-center justify-between border border-white/20 shadow-md hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#F5B82E]" />
                <span>Chat with Crew</span>
              </span>
              <ChevronRight className="w-4 h-4 text-white/70" />
            </button>
          </div>
        </div>

        {/* BOTTOM ROW - BOX 3: DAY-BY-DAY ITINERARY (4 COLS) */}
        <div
          onClick={() => setActiveTab('itinerary')}
          className="lg:col-span-4 rounded-3xl border border-white/10 bg-[#1A1816] text-[#FDF0D5] p-5 shadow-xl hover:border-[#C1121F]/40 transition-all duration-300 flex flex-col justify-between min-h-[260px] cursor-pointer group"
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#C1121F]" />
                <span>Day-by-Day Itinerary</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-white/70 text-[10px] font-mono">
                {itineraryStages.length} Days
              </span>
            </div>

            <div className="space-y-2">
              {itineraryStages.slice(0, 2).map((stage, idx) => (
                <div key={idx} className="p-2.5 rounded-2xl bg-white/5 border border-white/5 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="px-2 py-0.5 rounded-md bg-[#C1121F] text-white text-[9.5px] font-mono font-black uppercase">
                      {stage.day}
                    </span>
                    <span className="text-[10px] text-white/60 font-mono">
                      {stage.time}
                    </span>
                  </div>
                  <p className="font-bold text-xs text-white truncate">{stage.title}</p>
                  <p className="text-[10.5px] text-white/60 truncate">Milestone: {stage.milestone}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2">
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-[#C1121F] to-[#F5B82E] h-full rounded-full w-2/3" />
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-[#FDF0D5]/90 group-hover:text-white transition-colors">
              <span>Open Itinerary Planner</span>
              <ChevronRight className="w-4 h-4 text-[#C1121F] group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>

        {/* BOTTOM ROW - BOX 4: EXPENSE SPLITTER & BUDGET (4 COLS) */}
        <div
          onClick={() => setActiveTab('expenses')}
          className="lg:col-span-4 rounded-3xl border border-white/10 bg-[#1A1816] text-[#FDF0D5] p-5 shadow-xl hover:border-[#C1121F]/40 transition-all duration-300 flex flex-col justify-between min-h-[260px] cursor-pointer group"
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-emerald-400" />
                <span>Expense Splitter</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                Live Split
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-[10px] text-white/60 uppercase font-mono tracking-wider">Per Person Share</p>
              <p className="text-2xl font-black text-white font-mono">
                ₹{perPersonCost.toLocaleString('en-IN')}
              </p>
              <p className="text-[10px] text-white/50 font-mono">
                Total Spend: ₹{totalExpenseCost.toLocaleString('en-IN')} • {crewCount} Crew Members
              </p>
            </div>

            <div
              className="mt-3 p-2.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between cursor-pointer"
              onClick={(e) => {
                e.stopPropagation()
                setIsEqualSplit(!isEqualSplit)
              }}
            >
              <span className="text-xs font-bold text-white">
                {isEqualSplit ? 'Equal Crew Split' : 'Weighted Custom Split'}
              </span>
              <div
                className={`w-9 h-5 rounded-full transition-colors p-0.5 flex items-center ${
                  isEqualSplit ? 'bg-emerald-500' : 'bg-white/20'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    isEqualSplit ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-bold text-[#FDF0D5]/90 group-hover:text-white transition-colors">
            <span>Open Expense Splitter</span>
            <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* BOTTOM ROW - BOX 5: EXPEDITION VAULT & PHOTOS (4 COLS) */}
        <div
          onClick={() => setActiveTab('photos')}
          className="lg:col-span-4 rounded-3xl border border-white/10 bg-[#1A1816] text-[#FDF0D5] p-5 shadow-xl hover:border-[#C1121F]/40 transition-all duration-300 flex flex-col justify-between min-h-[260px] cursor-pointer group"
        >
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[#F5B82E]" />
                <span>Expedition Vault & Photos</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-white/70 text-[10px] font-mono">
                {(photos || []).length} Photos
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(((photos && photos.length > 0)
                ? photos.slice(0, 3).map((p) => p.url)
                : [trip.coverImage, trip.coverImage, trip.coverImage]
              ).filter(Boolean)).map((url, i) => (
                <div key={i} className="h-16 rounded-xl overflow-hidden border border-white/10 relative">
                  <img src={url} alt="Snap" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                </div>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium mt-2.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Cloud Document Vault & Photos</span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-center gap-1.5 py-0.5">
              <span className="w-2 h-2 rounded-full bg-white/40" />
              <span className="w-2 h-2 rounded-full bg-white/40" />
              <span className="w-4 h-2 rounded-full bg-[#F5B82E]" />
              <span className="w-2 h-2 rounded-full bg-white/40" />
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-[#FDF0D5]/90 group-hover:text-white transition-colors">
              <span>Open Photo Gallery & Vault</span>
              <ChevronRight className="w-4 h-4 text-[#F5B82E] group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
