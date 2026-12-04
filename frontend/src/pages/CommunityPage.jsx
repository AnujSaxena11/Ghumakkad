import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import NavbarDock from '../components/NavbarDock'
import Footer from '../components/Footer'
import CommunityHeader from '../components/community/CommunityHeader'
import TripFilters, { INITIAL_FILTERS } from '../components/community/TripFilters'
import TripGrid from '../components/community/TripGrid'
import TripDetailsModal from '../components/community/TripDetailsModal'
import JoinRequestModal from '../components/community/JoinRequestModal'
import MyTripsManager from '../components/community/MyTripsManager'
import PreJoinChatModal from '../components/community/PreJoinChatModal'
import ErrorBoundary from '../components/ErrorBoundary'
import useConfirmDialog from '../hooks/useConfirmDialog'

import {
  getPublicTrips,
  sendJoinRequest,
  cancelJoinRequest,
  acceptJoinRequest,
  rejectJoinRequest,
  leaveTrip,
  getUserJoinedTrips,
  getUserCreatedTrips,
  fetchUserTripsFromBackend,
  isTripExcludedFromPublic,
  checkDateOverlap,
  parseTripDates,
} from '../services/communityService'
import { requestService as requestStore } from '../services/requestService'

export default function CommunityPage() {
  const navigate = useNavigate()
  const { confirm, confirmationDialog } = useConfirmDialog()

  // ─── AUTHENTICATED USER STATE ───
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ghummakad_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  // ─── PRIMARY TAB: 'all' | 'joined' | 'pending' | 'hosted' ───
  const [activeTab, setActiveTab] = useState('all')

  // ─── FILTER STATE ───
  const [filters, setFilters] = useState(INITIAL_FILTERS)

  // ─── TRIPS REPOSITORY ───
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // ─── REQUEST STORE TRACKING ───
  const [sentRequests, setSentRequests] = useState(() => requestStore.getSentRequests())
  const [incomingRequests, setIncomingRequests] = useState(() => requestStore.getReceivedRequests())

  // ─── JOINED & CREATED EXPEDITIONS ───
  const [userJoinedTrips, setUserJoinedTrips] = useState(() => getUserJoinedTrips(currentUser))
  const [userCreatedTrips, setUserCreatedTrips] = useState(() => getUserCreatedTrips(currentUser))

  // ─── MODALS: 'details' | 'join' | 'create' | 'inquiry' | null ───
  const [activeModal, setActiveModal] = useState(null)
  const [selectedTrip, setSelectedTrip] = useState(null)

  // ─── 1-ON-1 PRE-JOIN VERIFICATION CHAT STATE ───
  const [chatTrip, setChatTrip] = useState(null)
  const [chatApplicant, setChatApplicant] = useState(null)
  const [showChatModal, setShowChatModal] = useState(false)
  const [isChatHost, setIsChatHost] = useState(false)

  const handleOpenApplicantChatFromManager = (trip, req) => {
    setChatTrip(trip)
    setChatApplicant({ ...req, isJoinRequest: true })
    setIsChatHost(true)
    setShowChatModal(true)
  }

  const handleOpenInquiryChatFromManager = (trip, inquiry) => {
    setChatTrip(trip)
    setChatApplicant({ ...inquiry, isJoinRequest: false })
    setIsChatHost(true)
    setShowChatModal(true)
  }

  const handleOpenHostChatFromManager = (req) => {
    const matchingTrip = trips.find(
      (t) => (t.code || t.id || '').toUpperCase() === (req.tripCode || '').toUpperCase()
    ) || { code: req.tripCode, title: req.tripTitle, organizer: req.hostName }
    setChatTrip(matchingTrip)
    setChatApplicant({
      name: currentUser.name,
      email: currentUser.email,
      avatar: (currentUser.name || 'E').charAt(0).toUpperCase(),
      message: req.message,
      status: req.status,
    })
    setIsChatHost(false)
    setShowChatModal(true)
  }

  // ─── TOAST FEEDBACK ───
  const [toastMessage, setToastMessage] = useState('')
  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3800)
  }

  // Load Trips on Mount & on Storage Updates
  const refreshTrips = async () => {
    setLoading(true)
    setError(null)
    try {
      await fetchUserTripsFromBackend(currentUser)
      requestStore.syncFromCloud()
      const data = await getPublicTrips()
      setTrips(data)
      setUserJoinedTrips(getUserJoinedTrips(currentUser))
      setUserCreatedTrips(getUserCreatedTrips(currentUser))
    } catch (err) {
      setError('Unable to load expeditions. Please check your network.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshTrips()
  }, [])

  // Reactive Store Sync (Navbar, Bookshelf, Dashboard, Community, Cross-Tab)
  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('ghummakad_user')
        if (saved) setCurrentUser(JSON.parse(saved))
      } catch {}
      setSentRequests([...requestStore.getSentRequests()])
      setIncomingRequests([...requestStore.getReceivedRequests()])
      setUserJoinedTrips(getUserJoinedTrips(currentUser))
      setUserCreatedTrips(getUserCreatedTrips(currentUser))
    }
    window.addEventListener('ghummakad-request-update', handleSync)
    window.addEventListener('ghummakad-user-switched', handleSync)
    window.addEventListener('storage', handleSync)
    return () => {
      window.removeEventListener('ghummakad-request-update', handleSync)
      window.removeEventListener('ghummakad-user-switched', handleSync)
      window.removeEventListener('storage', handleSync)
    }
  }, [currentUser])

  // ═════════════════════════════════════════════════════════════════════════
  // MULTI-FACETED FILTER & SORT ENGINE (100% UNIQUE TRIPS, NO COMPLETED/FULL TRIPS)
  // ═════════════════════════════════════════════════════════════════════════
  const filteredTrips = useMemo(() => {
    // 1. Strict deduplication pool
    const seenCodes = new Set()
    const deduplicatedTrips = []

    for (const t of trips) {
      if (!t) continue
      const codeKey = (t.code || t.id || '').toUpperCase().trim()
      if (codeKey && !seenCodes.has(codeKey)) {
        seenCodes.add(codeKey)
        deduplicatedTrips.push(t)
      } else if (!codeKey) {
        deduplicatedTrips.push(t)
      }
    }

    return deduplicatedTrips.filter((t) => {
      // 0. Exclude completed, full-capacity, hosted, and already-joined expeditions from Public Discovery
      if (t.status === 'completed' || t.isCompleted === true) return false
      if (isTripExcludedFromPublic(t, currentUser, userJoinedTrips, userCreatedTrips, sentRequests)) {
        return false
      }
      const remainingSpots = t.spotsRemaining ?? t.spotsLeft ?? ((t.maxPeople || 6) - (t.memberCount || t.members?.length || 0))
      if (remainingSpots <= 0) return false

      // 1. General Search Query
      if (filters.search.trim()) {
        const q = filters.search.toLowerCase().trim()
        const matchesSearch =
          (t.title && t.title.toLowerCase().includes(q)) ||
          (t.destination && t.destination.toLowerCase().includes(q)) ||
          (t.startingLocation && t.startingLocation.toLowerCase().includes(q)) ||
          (t.hostName && t.hostName.toLowerCase().includes(q)) ||
          (t.host && t.host.toLowerCase().includes(q)) ||
          (t.organizer && t.organizer.toLowerCase().includes(q)) ||
          (t.code && t.code.toLowerCase().includes(q)) ||
          (t.tags && t.tags.some((tag) => tag.toLowerCase().includes(q))) ||
          (t.tagline && t.tagline.toLowerCase().includes(q))
        if (!matchesSearch) return false
      }

      // 2. Category Filter
      if (filters.category !== 'All' && t.category !== filters.category) {
        return false
      }

      // 3. Destination Specific Input
      if (filters.destination.trim()) {
        const dest = filters.destination.toLowerCase().trim()
        if (!t.destination || !t.destination.toLowerCase().includes(dest)) {
          return false
        }
      }

      // 4. Starting Location Specific Input
      if (filters.startingLocation.trim()) {
        const start = filters.startingLocation.toLowerCase().trim()
        const actualStart = t.startingLocation || t.route?.split('→')[0]?.trim() || ''
        if (!actualStart.toLowerCase().includes(start)) {
          return false
        }
      }

      // 5. Earliest Departure Date Filter (local midnight comparison)
      if (filters.startDate) {
        const dates = parseTripDates(t)
        const parts = filters.startDate.split('-').map(Number)
        const filterStart = parts.length === 3 ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date(filters.startDate)
        if (dates?.isValid && dates.start < filterStart) {
          return false
        }
      }

      // 6. Trip Duration Filter
      if (filters.duration !== 'All') {
        const durationStr = t.duration || ''
        const daysMatch = durationStr.match(/(\d+)\s*Days?/i)
        const days = daysMatch ? parseInt(daysMatch[1], 10) : 7

        if (filters.duration === 'short' && days >= 5) return false
        if (filters.duration === 'medium' && (days < 5 || days > 7)) return false
        if (filters.duration === 'long' && (days < 8 || days > 10)) return false
        if (filters.duration === 'extended' && days <= 10) return false
      }

      // 7. Budget Filter
      if (filters.budget !== 'All') {
        const costStr = t.cost || t.budget || '0'
        const rawNum = parseInt(costStr.replace(/[^0-9]/g, ''), 10) || 15000

        if (filters.budget === 'under-10k' && rawNum > 10000) return false
        if (filters.budget === '10k-20k' && (rawNum < 10000 || rawNum > 20000)) return false
        if (filters.budget === '20k-30k' && (rawNum < 20000 || rawNum > 30000)) return false
        if (filters.budget === 'above-30k' && rawNum <= 30000) return false
      }

      // 8. Available Spots Filter
      if (filters.spots !== 'All') {
        const spots = t.spotsRemaining ?? t.spotsLeft ?? 2
        if (filters.spots === '1' && spots < 1) return false
        if (filters.spots === '2' && spots < 2) return false
        if (filters.spots === '3+' && spots < 3) return false
      }

      // 9. Travel Style Filter
      if (filters.travelStyle !== 'All') {
        const style = t.travelStyle || t.category || ''
        if (!style.toLowerCase().includes(filters.travelStyle.toLowerCase())) {
          return false
        }
      }

      return true
    }).sort((a, b) => {
      // Sorting Options
      if (filters.sort === 'recent') {
        return (b.id || '').localeCompare(a.id || '')
      }
      if (filters.sort === 'budget-asc') {
        const numA = parseInt((a.cost || a.budget || '0').replace(/[^0-9]/g, ''), 10) || 0
        const numB = parseInt((b.cost || b.budget || '0').replace(/[^0-9]/g, ''), 10) || 0
        return numA - numB
      }
      if (filters.sort === 'spots-desc') {
        const spotsA = a.spotsRemaining ?? a.spotsLeft ?? 0
        const spotsB = b.spotsRemaining ?? b.spotsLeft ?? 0
        return spotsB - spotsA
      }
      // Default: 'upcoming' (earliest date)
      const dateA = parseTripDates(a)?.start || new Date(8640000000000000)
      const dateB = parseTripDates(b)?.start || new Date(8640000000000000)
      return dateA - dateB
    })
  }, [trips, filters, currentUser, userJoinedTrips, userCreatedTrips, sentRequests])

  // ═════════════════════════════════════════════════════════════════════════
  // TRIP ACTIONS & MODAL HANDLERS
  // ═════════════════════════════════════════════════════════════════════════
  const handleViewDetails = (trip) => {
    if (!trip) return
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    const code = String(trip.code || trip.id || '').toUpperCase().trim()
    const isMemberOrHost = [...userJoinedTrips, ...userCreatedTrips].some(
      (t) => String(t?.code || t?.id || '').toUpperCase().trim() === code
    )
    if (isMemberOrHost && (trip.code || trip.id)) {
      navigate(`/trip/${encodeURIComponent(trip.code || trip.id)}`)
    } else {
      // Non-members see the public preview modal (with Request to Join) instead of the private trip workspace
      setSelectedTrip(trip)
      setActiveModal('details')
    }
  }

  const handleOpenJoinModal = (trip) => {
    // Critical Overlap Pre-Check against all joined & hosted trips
    const overlap = checkDateOverlap(trip, [...userJoinedTrips, ...userCreatedTrips])
    if (overlap.hasOverlap) {
      showToast(`Cannot join: Overlaps with your confirmed trip "${overlap.conflictingTrip?.title}".`)
    }
    setSelectedTrip(trip)
    setActiveModal('join')
  }

  const handleSendJoinRequestSubmit = async (trip, message) => {
    await sendJoinRequest(trip, message, currentUser)
    showToast(`Join request sent to ${trip.hostName || 'Host'}! Review your sent requests under 'My Trips'.`)
    refreshTrips()
  }

  const handleCancelSentRequest = async (tripCode, requestId) => {
    if (!await confirm({ title: 'Cancel this join request?', message: `Your pending request for #${tripCode} will be withdrawn.`, confirmLabel: 'Cancel request' })) return
    await cancelJoinRequest(tripCode, requestId)
    showToast(`Join request for #${tripCode} cancelled successfully.`)
    refreshTrips()
  }

  const handleAcceptApplicant = async (tripCode, requestId, applicantName) => {
    const result = await acceptJoinRequest(tripCode, requestId)
    if (result?.error) {
      showToast(result.error)
      return false
    }
    showToast(`Accepted ${applicantName} into #${tripCode}! Crew roster updated.`)
    refreshTrips()
    return true
  }

  const handleRejectApplicant = async (tripCode, requestId, applicantUserId = null) => {
    const result = await rejectJoinRequest(tripCode, requestId, applicantUserId)
    if (result?.error) {
      showToast(result.error)
      return false
    }
    showToast(`Declined join request for #${tripCode}.`)
    refreshTrips()
    return true
  }

  const handleLeaveTrip = async (trip) => {
    if (!await confirm({ title: 'Leave this trip?', message: `You will leave ${trip.title}, and your spot will reopen for others.`, confirmLabel: 'Leave trip' })) return
    try {
      await leaveTrip(trip, currentUser)
      showToast(`You have left ${trip.title}. Spot reopened on Community Discovery.`)
      await refreshTrips()
    } catch (err) {
      showToast(err.message || 'Could not leave trip.')
    }
  }

  const handleOpenContactHost = (trip) => {
    setChatTrip(trip)
    setChatApplicant({
      id: currentUser?.id,
      userId: currentUser?.id,
      name: currentUser?.name || 'Explorer',
      email: currentUser?.email || '',
      avatar: (currentUser?.name || 'E').charAt(0).toUpperCase(),
    })
    setIsChatHost(false)
    setShowChatModal(true)
  }

  const incomingPendingCount = incomingRequests.filter((r) => r.status === 'pending').length
  const sentPendingCount = sentRequests.filter((r) => r.status === 'pending').length

  return (
    <div className="min-h-screen bg-[#FDF0D5] text-[#1A1816] font-sans selection:bg-[#C1121F] selection:text-[#FDF0D5] flex flex-col justify-between overflow-x-hidden">
      {/* ─── DOCK NAVBAR ─── */}
      <NavbarDock />

      {/* ─── AMBIENT WARM ATMOSPHERIC GLOWS ─── */}
      <div className="fixed top-0 left-1/3 w-[650px] h-[380px] bg-gradient-to-br from-[#C1121F]/10 via-[#F5E5C9]/50 to-transparent rounded-full blur-[130px] pointer-events-none z-0" />
      <div className="fixed bottom-0 right-10 w-[550px] h-[480px] bg-gradient-to-tl from-[#C1121F]/8 via-[#FDF0D5] to-transparent rounded-full blur-[140px] pointer-events-none z-0" />

      {/* ─── FLOATING TOAST FEEDBACK ─── */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#1A1816] text-[#FDF0D5] px-4 py-2.5 rounded-2xl shadow-2xl border border-[#F5B82E]/40 flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-300">
          <Sparkles className="w-4 h-4 text-[#F5B82E]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── MAIN COMMUNITY BODY ─── */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pt-6 sm:pt-8 pb-20 flex-1 space-y-8">
        
        {/* 1. Header with Tab Switcher */}
        <CommunityHeader
          activeTab={activeTab}
          onTabChange={setActiveTab}
          joinedTripsCount={userJoinedTrips.length}
          incomingRequestsCount={incomingPendingCount}
          pendingSentCount={sentPendingCount}
        />

        {/* ═════════════════════════════════════════════════════════════════
            VIEW A: DISCOVER PUBLIC TRIPS
           ═════════════════════════════════════════════════════════════════ */}
        {(activeTab === 'all' || activeTab === 'explore') && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* Filter and Search Bar */}
            <TripFilters
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(INITIAL_FILTERS)}
              totalResults={filteredTrips.length}
            />

            {/* Public Trips Grid */}
            <TripGrid
              trips={filteredTrips}
              hasPublicTrips={trips.length > 0}
              loading={loading}
              error={error}
              onResetFilters={() => setFilters(INITIAL_FILTERS)}
              onViewDetails={handleViewDetails}
              onRequestJoin={handleOpenJoinModal}
              currentUser={currentUser}
              userJoinedTrips={[...userJoinedTrips, ...userCreatedTrips]}
              sentRequests={sentRequests}
            />
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════════
            VIEW B: MY TRIPS & REQUEST MANAGEMENT
           ═════════════════════════════════════════════════════════════════ */}
        {(activeTab === 'joined' || activeTab === 'pending' || activeTab === 'hosted' || activeTab === 'my-trips') && (
          <div className="animate-in fade-in duration-200">
            <MyTripsManager
              section={activeTab === 'my-trips' ? 'joined' : activeTab}
              onSectionChange={setActiveTab}
              createdTrips={userCreatedTrips}
              joinedTrips={userJoinedTrips}
              sentRequests={sentRequests}
              incomingRequests={incomingRequests}
              onCancelSentRequest={handleCancelSentRequest}
              onLeaveTrip={handleLeaveTrip}
              onAcceptApplicant={handleAcceptApplicant}
              onRejectApplicant={handleRejectApplicant}
              onViewTripDetails={handleViewDetails}
              onCreateNewTrip={() => setActiveModal('create')}
              onOpenInquiryChat={handleOpenInquiryChatFromManager}
              onOpenHostChat={handleOpenHostChatFromManager}
            />
          </div>
        )}
      </main>

      {/* ═════════════════════════════════════════════════════════════════
          MODAL 1: COMPLETE TRIP DETAILS VIEW
         ═════════════════════════════════════════════════════════════════ */}
      {activeModal === 'details' && selectedTrip && (
        <ErrorBoundary title="Failed to load trip details" onReset={() => setActiveModal(null)}>
          <TripDetailsModal
            trip={selectedTrip}
            onClose={() => setActiveModal(null)}
            onRequestJoin={handleOpenJoinModal}
            onCancelRequest={handleCancelSentRequest}
            onContactHost={handleOpenContactHost}
            currentUser={currentUser}
            userJoinedTrips={[...userJoinedTrips, ...userCreatedTrips]}
            sentRequests={sentRequests}
          />
        </ErrorBoundary>
      )}

      {/* ═════════════════════════════════════════════════════════════════
          MODAL 2: JOIN REQUEST FORM (WITH CRITICAL OVERLAP CHECK)
         ═════════════════════════════════════════════════════════════════ */}
      {activeModal === 'join' && selectedTrip && (
        <ErrorBoundary title="Failed to load join form" onReset={() => setActiveModal(null)}>
          <JoinRequestModal
            trip={selectedTrip}
            onClose={() => setActiveModal(null)}
            onSubmit={handleSendJoinRequestSubmit}
            userJoinedTrips={[...userJoinedTrips, ...userCreatedTrips]}
            sentRequests={sentRequests}
          />
        </ErrorBoundary>
      )}

      {/* ─── 1-ON-1 PRE-JOIN VERIFICATION CHAT MODAL ─── */}
      {showChatModal && chatTrip && chatApplicant && (
        <PreJoinChatModal
          isOpen={showChatModal}
          onClose={() => setShowChatModal(false)}
          trip={chatTrip}
          applicant={chatApplicant}
          isHost={isChatHost}
          currentUser={currentUser}
          onAcceptApplicant={(app) => {
            handleAcceptApplicant(chatTrip.code || chatTrip.id, app.id, app.name || app.applicantName)
          }}
          onDeclineApplicant={(id, _name, applicantUserId) => {
            return handleRejectApplicant(chatTrip.code || chatTrip.id, id, applicantUserId)
          }}
        />
      )}

      {/* ─── FOOTER ─── */}
      {confirmationDialog}

      <Footer />
    </div>
  )
}
