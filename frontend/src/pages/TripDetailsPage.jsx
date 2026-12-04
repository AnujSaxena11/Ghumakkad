import React, { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Compass,
  MapPin,
  Calendar,
  Clock,
  Users,
  Key,
  ArrowLeft,
  Share2,
  Check,
  ShieldCheck,
  Mountain,
  AlertTriangle,
  Plane,
  ChevronRight,
  Sparkles,
  Star,
  Award,
  CheckCircle2,
  UserPlus,
  Crown,
  UserCheck,
  XCircle,
  Clock3,
  Send,
  SlidersHorizontal,
  Info,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  FileText,
  Camera,
  MessageSquare,
  Plus,
  Upload,
  Download,
  Trash2,
  DollarSign,
  Sun,
  CloudRain,
  Wind,
  Navigation,
  ExternalLink,
  X,
  Globe,
  Lock,
  Hotel,
  Luggage,
  Bot,
} from 'lucide-react'
import NavbarDock from '../components/NavbarDock'
import Footer from '../components/Footer'
import PreJoinChatModal from '../components/community/PreJoinChatModal'
import { requestService as requestStore } from '../services/requestService'
import { scopedKey } from '../utils/userScope'
import { verifyOrRefreshSession } from '../utils/authSession'
import useConfirmDialog from '../hooks/useConfirmDialog'
import {
  leaveTrip,
  adjustTripMemberCount,
  getUserJoinedTrips,
  getUserCreatedTrips,
  getStoredCommunityTrip,
  sendJoinRequest,
  acceptJoinRequest,
  rejectJoinRequest,
  isTripMarkedPrivate,
  setTripVisibility,
  hasTripStarted,
} from '../services/communityService'
import { chatSocketService } from '../services/chatSocketService'
import {
  expenseService,
  computeLocalTripFinancials,
  isNumericTripId,
} from '../services/expenseService'
import { ChatMessagesSkeleton } from '../components/community/TripSkeleton'
import TripOverviewTab from '../components/trip/TripOverviewTab'
import TripItineraryTab from '../components/trip/TripItineraryTab'
import TripBudgetTab from '../components/trip/TripBudgetTab'
import TripChatTab from '../components/trip/TripChatTab'
import TripExpensesTab from '../components/trip/TripExpensesTab'
import TripDocumentsTab from '../components/trip/TripDocumentsTab'
import TripPhotosTab from '../components/trip/TripPhotosTab'
import SmartPackingAssistant from '../components/ai/SmartPackingAssistant'
import BudgetOptimizer from '../components/ai/BudgetOptimizer'
import TripFriendChat from '../components/ai/TripFriendChat'
import { api as aiApi } from '../services/aiApi'
import '../styles/aiStudio.css'

// All available sidebar navigation options
const ALL_SIDEBAR_TABS = [
  { id: 'overview', name: 'Overview', icon: Compass, desc: 'Expedition Hub' },
  { id: 'itinerary', name: 'Itinerary Builder', icon: Calendar, desc: 'Day-by-Day Planner' },
  { id: 'budget', name: 'Budget Planner', icon: DollarSign, desc: 'Manual & AI Target' },
  { id: 'stays', name: 'Stays & Transit', icon: Hotel, desc: 'AI Hotels & Booking' },
  { id: 'packing', name: 'Smart Packing', icon: Luggage, desc: 'Climate Checklist' },
  { id: 'chat', name: 'Expedition Chat', icon: MessageSquare, desc: 'Crew & Host Chat' },
  { id: 'expenses', name: 'Expense Splitter', icon: Receipt, desc: 'Cost & Balances' },
  { id: 'documents', name: 'Document Vault', icon: FileText, desc: 'Tickets & Permits' },
  { id: 'photos', name: 'Photo Gallery', icon: Camera, desc: 'Expedition Photos' },
]

export default function TripDetailsPage() {
  const { tripCode } = useParams()
  const navigate = useNavigate()
  const [dbNumericId, setDbNumericId] = useState(null)
  const [dbOwnerId, setDbOwnerId] = useState(null)

  // Always scroll to top when mounting or switching trip
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    setDbNumericId(null)
    setDbOwnerId(null)
  }, [tripCode])

  const [remoteTrip, setRemoteTrip] = useState(null)
  const [isLoadingRemoteTrip, setIsLoadingRemoteTrip] = useState(() => Boolean(tripCode))

  useEffect(() => {
    if (!tripCode) {
      setRemoteTrip(null)
      setIsLoadingRemoteTrip(false)
      return
    }
    let cancelled = false
    setIsLoadingRemoteTrip(true)
    const loadByCode = async () => {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
        const token = localStorage.getItem('ghummakad_token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const res = await fetch(`${backendUrl}/api/trip/by-code/${encodeURIComponent(tripCode)}`, {
          headers,
          credentials: 'include',
        })
        if (res.ok) {
          const data = await res.json().catch(() => ({}))
          if (data?.trip && !cancelled) {
            const t = data.trip
            const stored = getStoredCommunityTrip(t)
            const startingLocation = t.startingLocation || stored?.startingLocation || null
            const destination = t.destination || stored?.destination || t.title || 'Expedition'
            setRemoteTrip({
              ...stored,
              ...t,
              destination,
              startingLocation,
              coverImage: t.coverImage || t.image || null,
              dates: t.startDate && t.endDate ? `${t.startDate} – ${t.endDate}` : 'Upcoming',
              duration: t.totalDays ? `${t.totalDays} Days` : 'Custom Trip',
              route: `${startingLocation || 'Starting point not provided'} → ${destination}`,
            })
            if (Number.isInteger(Number(t.id))) {
              setDbNumericId(Number(t.id))
            }
          }
        }
      } catch {} finally {
        if (!cancelled) setIsLoadingRemoteTrip(false)
      }
    }
    loadByCode()
    return () => {
      cancelled = true
    }
  }, [tripCode])

  const rawTrip = remoteTrip

  // Resolve real PostgreSQL numeric trip ID ONLY for trips where user is a confirmed TripMembers row
  useEffect(() => {
    if (!rawTrip || Number.isInteger(Number(rawTrip.id))) return
    let cancelled = false
    const syncDbTripId = async () => {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
        const targetCode = String(rawTrip.code || '').toUpperCase().trim()
        const fetchMyTrips = async () => {
          const token = localStorage.getItem('ghummakad_token')
          const headers = token ? { Authorization: `Bearer ${token}` } : {}
          return fetch(`${backendUrl}/api/trip/trips`, { headers, credentials: 'include' })
        }
        let res = await fetchMyTrips()
        if (res.status === 401) {
          const refreshed = await verifyOrRefreshSession().catch(() => ({ authenticated: false }))
          if (refreshed?.authenticated) {
            res = await fetchMyTrips()
          }
        }
        if (!res.ok) return
        const data = await res.json().catch(() => ({}))
        const list = Array.isArray(data?.trips) ? data.trips : Array.isArray(data) ? data : []
        const compactTarget = targetCode.replace(/[^A-Z0-9]/g, '')
        const match = list.find((t) => {
          const inner = t?.Trip || t
          const c = String(inner?.joinCode || inner?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
          return c === compactTarget
        })
        const resolvedId = Number(match?.Trip?.id || match?.tripId || match?.id)
        if (Number.isInteger(resolvedId) && resolvedId > 0 && !cancelled) {
          setDbNumericId(resolvedId)
        }
      } catch {}
    }
    syncDbTripId()
    return () => {
      cancelled = true
    }
  }, [rawTrip?.code, rawTrip?.id])

  const trip = rawTrip
    ? {
        ...rawTrip,
        ...(dbNumericId ? { id: dbNumericId } : {}),
        ...(dbOwnerId ? { ownerId: dbOwnerId } : {}),
      }
    : null

  // Normalize legacy hyphenated URLs (e.g. /trip/GHUM-7K9A -> /trip/GHUM7K9A)
  useEffect(() => {
    if (trip?.code && tripCode && tripCode !== trip.code && tripCode.toUpperCase().replace(/[^A-Z0-9]/g, '') === trip.code.toUpperCase()) {
      navigate(`/trip/${encodeURIComponent(trip.code)}`, { replace: true })
    }
  }, [trip?.code, tripCode, navigate])

  if (!trip && isLoadingRemoteTrip) {
    return (
      <div className="min-h-screen bg-[#FDF0D5] text-[#1A1816] font-sans flex flex-col justify-between">
        <NavbarDock />
        <main className="max-w-[700px] mx-auto w-full px-4 py-28 text-center flex flex-col items-center justify-center">
          <div className="w-10 h-10 border-4 border-[#C1121F]/25 border-t-[#C1121F] rounded-full animate-spin mb-4" />
          <p className="text-sm font-bold text-[#1A1816]/75">Loading expedition #{tripCode?.toUpperCase()}...</p>
        </main>
        <Footer />
      </div>
    )
  }

  // Gracefully handle non-existent trip without fabricating fake data
  if (!trip) {
    return (
      <div className="min-h-screen bg-[#FDF0D5] text-[#1A1816] font-sans flex flex-col justify-between selection:bg-[#C1121F] selection:text-[#FDF0D5]">
        <NavbarDock />
        <main className="max-w-[700px] mx-auto w-full px-4 py-28 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-3xl bg-[#C1121F]/10 border border-[#C1121F]/25 text-[#C1121F] flex items-center justify-center text-3xl mb-4 shadow-sm">
            ✦
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#C1121F] mb-1">
            Expedition Registry
          </span>
          <h1 className="font-brand font-black text-3xl sm:text-4xl text-[#1A1816] tracking-tight mb-3">
            Trip #{tripCode?.toUpperCase() || 'UNKNOWN'} Not Found
          </h1>
          <p className="text-sm text-[#1A1816]/70 max-w-md mx-auto mb-8 leading-relaxed">
            This expedition code does not exist in the Ghumakkad database. It may have been removed, or the 8-character access code was entered incorrectly.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/community')}
              className="px-5 py-2.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer flex items-center gap-2"
            >
              <Compass className="w-4 h-4" />
              <span>Explore Public Trips</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-5 py-2.5 rounded-full bg-white/80 hover:bg-white text-[#1A1816] border border-[#1A1816]/20 font-bold text-xs tracking-wider transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              Back to Dashboard
            </button>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <TripDetailsContent
      key={trip.code || trip.id}
      trip={trip}
      tripCode={tripCode}
      navigate={navigate}
      dbNumericId={dbNumericId}
      setDbOwnerId={setDbOwnerId}
    />
  )
}

function TripDetailsContent({ trip, tripCode, navigate, dbNumericId, setDbOwnerId }) {
  const [searchParams] = useSearchParams()
  const { confirm, confirmationDialog } = useConfirmDialog()
  const [copied, setCopied] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [openAiChat, setOpenAiChat] = useState(false)
  const isCompleted = trip.status === 'completed'
  const isDefaultCreator = trip.isCreator || trip.organizer?.toLowerCase().includes('you')

  // Sidebar Open / Close State (collapsible)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Active Tab state (supports ?tab=itinerary deep-link from AI Trip Builder; defaults to 'documents' if completed)
  const [activeTab, setActiveTab] = useState(() => {
    if (isCompleted) return 'documents'
    const requestedTab = searchParams.get('tab')
    if (requestedTab && ALL_SIDEBAR_TABS.some((t) => t.id === requestedTab)) {
      return requestedTab
    }
    return 'overview'
  })

  // Rich AI Trip Data State (persisted per trip code)
  const [aiTripData, setAiTripData] = useState(() => {
    try {
      const compact = String(trip.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
      const saved =
        localStorage.getItem(`ghummakad_ai_trip_${trip.code}`) ||
        (compact ? localStorage.getItem(`ghummakad_ai_trip_${compact}`) : null)
      if (saved) return JSON.parse(saved)
    } catch {}
    return null
  })

  useEffect(() => {
    if (activeTab !== 'itinerary' && activeTab !== 'budget') return
    let cancelled = false
    const tripCodeKey = String(trip.code || trip.id || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
    const loadSharedAiTrip = () => {
      aiApi.getSavedTrips()
        .then((res) => {
          if (cancelled) return
          const trips = Array.isArray(res?.data) ? res.data : []
          const shared = trips.find((item) => {
            const itemCode = String(item?.tripCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
            const itemId = String(item?.id || '').replace(/^trip_/i, '').toUpperCase().replace(/[^A-Z0-9]/g, '')
            return itemCode === tripCodeKey || itemId === tripCodeKey
          })
          if (shared) setAiTripData(shared)
        })
        .catch((err) => console.error('Failed to load shared trip AI data:', err))
    }

    loadSharedAiTrip()
    const refreshTimer = activeTab === 'budget' && !aiTripData?.budgetPlan
      ? window.setInterval(loadSharedAiTrip, 10000)
      : null
    return () => {
      cancelled = true
      if (refreshTimer) window.clearInterval(refreshTimer)
    }
  }, [activeTab, trip.code, trip.id, aiTripData?.budgetPlan])

  // ─── AUTHENTICATED USER STATE ───
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ghummakad_user')
      return saved ? JSON.parse(saved) : { name: 'Apoorv Mehrotra', email: 'apoorv@example.com' }
    } catch {
      return null
    }
  })

  // Synchronize user across tabs and switch actions
  useEffect(() => {
    const handleUserSync = () => {
      try {
        const saved = localStorage.getItem('ghummakad_user')
        if (saved) setCurrentUser(JSON.parse(saved))
      } catch { }
    }
    window.addEventListener('ghummakad-user-switched', handleUserSync)
    window.addEventListener('storage', handleUserSync)
    return () => {
      window.removeEventListener('ghummakad-user-switched', handleUserSync)
      window.removeEventListener('storage', handleUserSync)
    }
  }, [])

  // ─── AUTHENTIC HOST DETERMINATION (STRICTLY BY USER ID & EMAIL, NEVER DISPLAY NAME) ───
  const isHost = useMemo(() => {
    if (!currentUser || !trip) return false
    const hasRealUserId = Number.isInteger(Number(currentUser.id))
    const uEmail = (currentUser.email || '').toLowerCase().trim()

    // 1. Explicit ownerId is authoritative when both IDs exist
    if (trip.ownerId && hasRealUserId) {
      return Number(trip.ownerId) === Number(currentUser.id)
    }
    // 2. Email matching
    const knownOwnerEmail = (trip.ownerEmail || trip.organizerEmail || trip.hostEmail || '').toLowerCase().trim()
    if (uEmail && knownOwnerEmail) {
      return knownOwnerEmail === uEmail
    }
    // 3. Local created trip flag scoped to matching email
    if (trip.isCreator && (!trip.ownerEmail || trip.ownerEmail.toLowerCase().trim() === uEmail)) {
      return true
    }
    return false
  }, [trip, currentUser])

  const roleMode = isHost ? 'creator' : 'explorer'

  // Helper: Determine whether current user is already a confirmed member/host of this trip (strictly by userId / email)
  const isCommittedMember = (crewList = []) => {
    if (isHost) return true
    const targetCode = String(trip.code || trip.id || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
    const targetId = String(trip.id || '').toUpperCase()
    try {
      const joined = getUserJoinedTrips(currentUser) || []
      const created = getUserCreatedTrips(currentUser) || []
      const inUserLists = [...joined, ...created].some((t) => {
        const c = String(t?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
        const id = String(t?.id || '').toUpperCase()
        return (targetCode && c === targetCode) || (targetId && id === targetId)
      })
      if (inUserLists) return true
    } catch { }
    const hasRealUserId = Number.isInteger(Number(currentUser?.id))
    const userEmailLower = (currentUser?.email || '').toLowerCase().trim()
    const membersToCheck = [...(trip.members || []), ...(crewList || [])]
    return membersToCheck.some((m) => {
      if (m?.userId && hasRealUserId && Number(m.userId) === Number(currentUser.id)) return true
      if (m?.email && userEmailLower && m.email.toLowerCase().trim() === userEmailLower) return true
      return false
    })
  }

  // Model A: Explorer Join Request Status ('not_requested' | 'pending' | 'accepted')
  const [joinStatus, setJoinStatus] = useState(() => {
    if (isCommittedMember()) return 'accepted'
    try {
      const sent = requestStore.getSentRequests()
      const req = sent.find((r) => (r.tripCode || '').toUpperCase() === (trip.code || trip.id || '').toUpperCase())
      if (req?.status) return req.status
      const saved = localStorage.getItem(scopedKey(`ghummakad_join_status_${trip.code}`, currentUser))
      if (saved) return saved
    } catch { }
    return 'not_requested'
  })

  // Confirmed crew members ONLY (Host or accepted member; outsiders & pending requests are NOT accepted)
  const isAcceptedMember = joinStatus === 'accepted' || roleMode === 'creator'

  // Strict sidebar visibility:
  // - Completed trips: only confirmed crew see Document Vault, Expense Splitter, Chat; non-members see Chat only
  // - Active/Upcoming trips: confirmed crew see all tabs; outsiders/pending requests only see Overview & Chat
  const sidebarTabs = useMemo(() => {
    if (isCompleted) {
      return isAcceptedMember
        ? ALL_SIDEBAR_TABS.filter((t) => ['documents', 'expenses', 'chat'].includes(t.id))
        : ALL_SIDEBAR_TABS.filter((t) => t.id === 'chat')
    }
    if (!isAcceptedMember) {
      return ALL_SIDEBAR_TABS.filter((t) => ['overview', 'chat'].includes(t.id))
    }
    return ALL_SIDEBAR_TABS
  }, [isCompleted, isAcceptedMember])

  // Ensure activeTab stays within allowed tabs for the user's membership status
  useEffect(() => {
    const allowedIds = sidebarTabs.map((t) => t.id)
    if (!allowedIds.includes(activeTab)) {
      setActiveTab(allowedIds[0] || 'overview')
    }
  }, [sidebarTabs, activeTab])

  // Host-only Public (Community) vs Private visibility toggle
  const tripHasStarted = useMemo(() => hasTripStarted(trip), [trip])
  const [isPublicTrip, setIsPublicTrip] = useState(() => {
    if (hasTripStarted(trip)) return false
    if (isTripMarkedPrivate(trip)) return false
    if (trip?.isPublic === false) return false
    return true
  })

  useEffect(() => {
    if (tripHasStarted && isPublicTrip) {
      setIsPublicTrip(false)
    }
  }, [tripHasStarted, isPublicTrip])

  const handleToggleTripVisibility = async () => {
    if (!isHost) return
    if (tripHasStarted) {
      setIsPublicTrip(false)
      showToast('Trip has already started — it stays private forever with its final crew.')
      return
    }
    const nextPublic = !isPublicTrip
    setIsPublicTrip(nextPublic)
    const res = await setTripVisibility(trip, nextPublic, currentUser)
    if (res && res.ok === false) {
      setIsPublicTrip(!nextPublic)
      showToast(res.error || 'Could not update trip visibility.')
      return
    }
    showToast(
      nextPublic
        ? `Trip #${trip.code} is now Public on the Community board.`
        : `Trip #${trip.code} is now Private (Invite Code only).`
    )
  }

  // Deduplicate crew roster and replace generic "You" with the logged-in user's real name
  const dedupeCrewList = (list = []) => {
    const userName = (currentUser?.name || '').trim()
    const userNameLower = userName.toLowerCase()
    const hasNamedSelf =
      Boolean(userNameLower) &&
      list.some((m) => (m?.name || '').toLowerCase().trim() === userNameLower)
    const seen = new Set()
    const result = []
    for (const m of list) {
      if (!m || !m.name) continue
      const nLower = m.name.toLowerCase().trim()
      const isGenericYou = nLower === 'you' || nLower === 'you (host)'
      if (hasNamedSelf && isGenericYou) continue
      const isSelf = isGenericYou || (Boolean(userNameLower) && nLower === userNameLower)
      const resolvedName = isGenericYou && userName ? userName : m.name
      const key = isSelf ? '__self__' : nLower
      if (seen.has(key)) continue
      seen.add(key)
      result.push({
        ...m,
        name: resolvedName,
        avatar: m.avatar === 'Y' && userName ? userName.charAt(0).toUpperCase() : m.avatar,
        isSelf,
      })
    }
    return result
  }

  // Active Crew list
  const [activeCrew, setActiveCrew] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_active_crew_${trip.code}`)
      if (saved) return dedupeCrewList(JSON.parse(saved))
    } catch { }
    return dedupeCrewList(trip.members || [])
  })

  // Pending Join Requests (Host perspective)
  const [pendingRequests, setPendingRequests] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_pending_requests_${trip.code}`)
      if (saved) return JSON.parse(saved)
    } catch { }
    return []
  })

  // Load all request states for the host dashboard and keep the applicant status in sync.
  useEffect(() => {
    let cancelled = false
    const refreshRequests = async () => {
      try {
        const sent = requestStore.getSentRequests()
        const req = sent.find((item) =>
          (item.tripId && String(item.tripId) === String(trip.id)) ||
          String(item.tripCode || '').toUpperCase() === String(trip.code || trip.id || '').toUpperCase()
        )
        if (isCommittedMember(activeCrew)) setJoinStatus('accepted')
        else setJoinStatus(req?.status || 'not_requested')
      } catch { }

      if (!isHost || !Number.isInteger(Number(trip.id))) return
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
        const token = localStorage.getItem('ghummakad_token')
        const response = await fetch(`${backendUrl}/api/request/${trip.id}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: 'include',
        })
        if (!response.ok) return
        const data = await response.json().catch(() => ({}))
        if (cancelled) return
        setPendingRequests((Array.isArray(data.allRequests) ? data.allRequests : []).map((request) => ({
          ...request,
          id: String(request.id),
          tripId: Number(trip.id),
          tripCode: trip.code,
          tripTitle: trip.title,
          applicantUserId: request.userId,
          name: request.UserAuth?.name || request.userAuth?.name || 'Explorer',
          applicantName: request.UserAuth?.name || request.userAuth?.name || 'Explorer',
          email: request.UserAuth?.email || request.userAuth?.email || '',
          applicantEmail: request.UserAuth?.email || request.userAuth?.email || '',
          avatar: (request.UserAuth?.name || request.userAuth?.name || 'E').charAt(0).toUpperCase(),
          message: request.message || 'Join request submitted using the trip code.',
          status: request.status || 'pending',
          time: request.createdAt ? new Date(request.createdAt).toLocaleString() : 'Recently',
        })))
      } catch { }
    }
    refreshRequests()
    window.addEventListener('ghummakad-request-update', refreshRequests)
    window.addEventListener('storage', refreshRequests)
    return () => {
      cancelled = true
      window.removeEventListener('ghummakad-request-update', refreshRequests)
      window.removeEventListener('storage', refreshRequests)
    }
  }, [trip.id, trip.code, trip.title, isHost, activeCrew, currentUser?.id])

  // ─── 1-ON-1 PRE-JOIN CHAT MODAL STATE ───
  const [activeChatApplicant, setActiveChatApplicant] = useState(null)
  const [showPreJoinChat, setShowPreJoinChat] = useState(false)

  const handleOpenApplicantChat = (applicant) => {
    setActiveChatApplicant({ ...applicant, isJoinRequest: true })
    setShowPreJoinChat(true)
  }

  const handleOpenHostChat = () => {
    setActiveChatApplicant({
      name: currentUser?.name || 'Explorer',
      email: currentUser?.email || '',
      avatar: (currentUser?.name || 'E').charAt(0).toUpperCase(),
    })
    setShowPreJoinChat(true)
  }

  const handleSwitchTestingAccount = (targetEmail, targetName) => {
    const newUser = {
      name: targetName,
      email: targetEmail,
      id: targetEmail.includes('apoorv') ? 1 : 2,
    }
    localStorage.setItem('ghummakad_user', JSON.stringify(newUser))
    setCurrentUser(newUser)
    window.dispatchEvent(new CustomEvent('ghummakad-user-switched'))
    window.dispatchEvent(new CustomEvent('ghummakad-request-update'))
    showToast(`Switched active profile to ${targetName} (${targetEmail})`)
  }

  // Split mode toggle for Overview Bento Box
  const [isEqualSplit, setIsEqualSplit] = useState(true)

  // ─── ITINERARY STATE (Itinerary Builder matching itineraryModule) ────────────
  const [itineraryStages, setItineraryStages] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_itinerary_${trip.code}`)
      if (saved) return JSON.parse(saved)
    } catch { }
    return trip.itinerary || []
  })
  const [showAddStageModal, setShowAddStageModal] = useState(false)
  const [newStage, setNewStage] = useState({
    day: `Day ${(itineraryStages.length || 0) + 1}`,
    title: '',
    desc: '',
    time: '08:00 AM – 04:00 PM',
    milestone: 'Planned Milestone',
  })

  // ─── EXPENSE SPLITTER STATE (Matching expenseModule) ─────────────────────────
  const [expenses, setExpenses] = useState(() => {
    const normalizeExpensePayer = (list) =>
      (list || []).map((exp) => {
        const rawPayer = typeof exp?.paidBy === 'object' ? exp.paidBy?.name : exp?.paidBy
        if (rawPayer && rawPayer.toLowerCase().trim() === 'you') {
          return { ...exp, paidBy: currentUser?.name || 'Apoorv Mehrotra' }
        }
        return exp
      })
    try {
      const saved = localStorage.getItem(`ghummakad_expenses_${trip.code}`)
      if (saved) return normalizeExpensePayer(JSON.parse(saved))
    } catch { }
    return [
      {
        id: 'exp-1',
        title: 'High-Altitude 4x4 Gypsy Fuel & Tolls',
        amount: 8400,
        paidBy: currentUser?.name || 'Apoorv Mehrotra',
        date: '2026-12-01',
        category: 'Transport',
      },
      {
        id: 'exp-2',
        title: 'Basecamp Homestay & Traditional Meals',
        amount: 6200,
        paidBy: 'Priya Sharma',
        date: '2026-12-01',
        category: 'Accommodation',
      },
      {
        id: 'exp-3',
        title: 'National Park Wildlife & Inner Line Permits',
        amount: 2400,
        paidBy: 'Rohan Kapoor',
        date: '2026-12-01',
        category: 'Permits',
      },
    ]
  })
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false)
  const [expenseSubTab, setExpenseSubTab] = useState('all-expenses') // 'all-expenses' | 'balances' | 'settle-up' | 'all-settlements'
  const [settlements, setSettlements] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_settlements_${trip.code}`)
      if (saved) return JSON.parse(saved)
    } catch { }
    return []
  })
  const [backendFinancials, setBackendFinancials] = useState(null)
  const [useBackendExpenses, setUseBackendExpenses] = useState(false)
  const [expenseFormError, setExpenseFormError] = useState('')
  const [newExpense, setNewExpense] = useState({
    title: '',
    amount: '',
    paidBy: 'You',
    category: 'General',
    splitType: 'equal',
    participants: [],
    customSplits: {},
  })

  // ─── BUDGET PLANNER STATE (Manual + AI-ready hook) ───────────────────────────
  const [budgetPlan, setBudgetPlan] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_budget_${trip.code}`)
      if (saved) return JSON.parse(saved)
    } catch { }
    return {
      mode: 'manual',
      totalTarget: 25000,
      categories: [
        { id: 'cat-transport', name: 'Transport', allocated: 9000 },
        { id: 'cat-stay', name: 'Accommodation', allocated: 7500 },
        { id: 'cat-food', name: 'Food & Rations', allocated: 4500 },
        { id: 'cat-permits', name: 'Permits', allocated: 2500 },
        { id: 'cat-general', name: 'General', allocated: 1500 },
      ],
    }
  })
  const [newBudgetCat, setNewBudgetCat] = useState({ name: '', allocated: '' })

  // ─── DOCUMENT VAULT STATE (Real uploaded & backend DB documents only) ──────────
  const [documents, setDocuments] = useState(() => {
    try {
      const compact = String(trip.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
      const hyphenated = compact.length === 8 ? `${compact.slice(0, 4)}-${compact.slice(4)}` : trip.code
      const saved =
        localStorage.getItem(`ghummakad_docs_${trip.code}`) ||
        localStorage.getItem(`ghummakad_docs_${hyphenated}`)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          return parsed.filter((d) => Boolean(d?.fileUrl) || Number.isInteger(Number(d?.id)))
        }
      }
    } catch { }
    return []
  })
  const [showUploadDocModal, setShowUploadDocModal] = useState(false)
  const [newDoc, setNewDoc] = useState({
    title: '',
    category: 'Government Permit',
    fileName: '',
  })
  const [docFile, setDocFile] = useState(null)
  const [isUploadingDoc, setIsUploadingDoc] = useState(false)
  const [docUploadError, setDocUploadError] = useState('')

  // Fetch real documents from DB when trip has a numeric DB ID (confirmed crew only)
  useEffect(() => {
    if (!isNumericTripId(trip) || !isAcceptedMember) return
    const loadCloudDocs = async () => {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
        const token = localStorage.getItem('ghummakad_token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const res = await fetch(`${backendUrl}/api/document/trips/${trip.id}/docs`, {
          headers,
          credentials: 'include',
        })
        if (res.ok) {
          const rows = await res.json()
          if (Array.isArray(rows)) {
            setDocuments(
              rows.map((d) => ({
                id: d.id,
                title: d.title,
                category: d.description || 'Document',
                fileUrl: d.fileUrl,
                size: 'Cloud File',
                uploadedBy: Number(d.userId) === Number(currentUser?.id) ? (currentUser?.name || 'You') : `Member #${d.userId}`,
                date: d.createdAt ? new Date(d.createdAt).toLocaleDateString() : 'Cloud',
                userId: d.userId,
              }))
            )
          }
        }
      } catch {}
    }
    loadCloudDocs()
  }, [trip.id, isAcceptedMember])

  // ─── CHAT STATE (Matching chatModule & publicTripInquiry) ────────────────────
  const [chatMessages, setChatMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(`ghummakad_chat_${trip.code}`)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          // Clean out any historical fake auto-reply strings if present
          return parsed.filter((m) => !m.text?.includes('Noted! Thanks for the update'))
        }
      }
    } catch { }
    return []
  })
  const [chatInput, setChatInput] = useState('')

  // Sync real confirmed crew from PostgreSQL for ALL viewers (members & non-members)
  useEffect(() => {
    if (!trip?.code) return
    let cancelled = false
    const loadRealCrew = async () => {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
        const token = localStorage.getItem('ghummakad_token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const endpoint = dbNumericId
          ? `${backendUrl}/api/trip/trip/${dbNumericId}`
          : `${backendUrl}/api/trip/by-code/${encodeURIComponent(trip.code)}`
        const res = await fetch(endpoint, {
          headers,
          credentials: 'include',
        })
        if (!res.ok) return
        const data = await res.json().catch(() => ({}))
        const dbMembers = data?.trip?.members
        if (data?.trip?.ownerId && !cancelled) {
          setDbOwnerId(Number(data.trip.ownerId))
        }
        if (Array.isArray(dbMembers) && dbMembers.length > 0 && !cancelled) {
          setActiveCrew(dedupeCrewList(dbMembers))
          if (dbNumericId || data?.trip?.isCurrentUserMember) {
            setJoinStatus('accepted')
          } else {
            setJoinStatus((prev) => (prev === 'pending' ? 'pending' : 'not_requested'))
          }
        }
      } catch {}
    }
    loadRealCrew()
    return () => {
      cancelled = true
    }
  }, [dbNumericId, trip?.code])

  // Load persisted Group Chat history from PostgreSQL
  useEffect(() => {
    if (!isAcceptedMember || !isNumericTripId(trip)) return
    let cancelled = false
    chatSocketService.fetchTripHistory(trip.id).then((rows) => {
      if (!Array.isArray(rows) || rows.length === 0 || cancelled) return
      setChatMessages(
        rows.map((m) => {
          const isMe =
            (currentUser?.id && Number(m.senderId) === Number(currentUser.id)) ||
            (currentUser?.email && m.senderId === currentUser.email)
          return {
            id: m.id,
            sender: isMe ? 'You' : (m.senderName || 'Crew Member'),
            senderRole: 'Crew Member',
            avatar: (m.senderName || 'C').charAt(0).toUpperCase(),
            text: m.isUnsent ? '' : m.message,
            isUnsent: Boolean(m.isUnsent),
            createdAt: m.createdAt,
            time: new Date(m.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isHost: false,
            senderId: m.senderId,
          }
        })
      )
    })
    return () => {
      cancelled = true
    }
  }, [trip?.id, isAcceptedMember, currentUser?.id, currentUser?.email])

  // Real-time Chat Socket connection & multi-tab synchronization
  useEffect(() => {
    const roomKey = isNumericTripId(trip) ? String(trip.id) : trip?.code
    if (!roomKey) return
    chatSocketService.joinTrip(roomKey)

    const unsubGroup = chatSocketService.subscribe('groupMessage', (msg) => {
      const msgTrip = String(msg?.tripId || '').toUpperCase()
      const matchesRoom =
        msgTrip === String(roomKey).toUpperCase() ||
        (trip?.code && msgTrip === String(trip.code).toUpperCase())
      if (msg && matchesRoom) {
        setChatMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev
          const isMe =
            (currentUser?.id && Number(msg.senderId) === Number(currentUser.id)) ||
            (currentUser?.email && msg.senderId === currentUser.email) ||
            (currentUser?.name && msg.senderName === currentUser.name)

          // If this is the server echo of our own optimistic message, replace temp id with DB id
          if (isMe) {
            const optIdx = prev.findIndex(
              (m) => String(m.id).startsWith('c-') && m.text === msg.message
            )
            if (optIdx !== -1) {
              return prev.map((m, idx) => (idx === optIdx ? { ...m, id: msg.id, createdAt: msg.createdAt || m.createdAt } : m))
            }
          }

          return [
            ...prev,
            {
              id: msg.id,
              sender: isMe ? 'You' : (msg.senderName || 'Crew Member'),
              senderRole: 'Crew Member',
              avatar: (msg.senderName || 'C').charAt(0).toUpperCase(),
              text: msg.message,
              createdAt: msg.createdAt || new Date().toISOString(),
              time: new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              isHost: false,
              senderId: msg.senderId,
            },
          ]
        })
      }
    })

    return () => {
      chatSocketService.leaveTrip(roomKey)
      unsubGroup()
    }
  }, [trip?.id, trip?.code, currentUser])

  // ─── PHOTO GALLERY STATE (Matching tripPhotoModule & Cloudinary) ──────────────────────────
  const [photos, setPhotos] = useState(() => {
    try {
      const compact = String(trip.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
      const hyphenated = compact.length === 8 ? `${compact.slice(0, 4)}-${compact.slice(4)}` : trip.code
      const saved =
        localStorage.getItem(`ghummakad_photos_${trip.code}`) ||
        localStorage.getItem(`ghummakad_photos_${hyphenated}`)
      if (saved) return JSON.parse(saved)
    } catch { }
    return trip.coverImage
      ? [{
          id: 'p-cover',
          url: trip.coverImage,
          caption: trip.title || 'Trip cover',
          author: trip.hostName || 'Trip host',
        }]
      : []
  })

  // Photo Upload Modal & Lightbox States
  const [showAddPhotoModal, setShowAddPhotoModal] = useState(false)
  const [selectedPhotoFile, setSelectedPhotoFile] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
  const [photoCaptionInput, setPhotoCaptionInput] = useState('')
  const [isPhotoUploading, setIsPhotoUploading] = useState(false)
  const [activeLightboxPhoto, setActiveLightboxPhoto] = useState(null)

  const formatCleanPhotoName = (rawName) => {
    const base = String(rawName || '')
      .replace(/\.[^/.]+$/, '')
      .replace(/-?removebg-?preview/gi, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (!base || /^[a-f0-9\s]{16,}$/i.test(base)) {
      return 'Expedition Photo'
    }
    return base
  }

  // Fetch real trip photos from PostgreSQL when trip has a numeric DB ID (confirmed crew only)
  useEffect(() => {
    if (!isNumericTripId(trip) || !isAcceptedMember) return
    const loadCloudPhotos = async () => {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
        const token = localStorage.getItem('ghummakad_token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const res = await fetch(`${backendUrl}/api/trip-photos/trips/${trip.id}/photos`, {
          headers,
          credentials: 'include',
        })
        if (res.ok) {
          const data = await res.json().catch(() => ({}))
          const rows = Array.isArray(data?.photos) ? data.photos : Array.isArray(data) ? data : []
          if (rows.length > 0) {
            setPhotos(
              rows.map((p) => ({
                id: p.id,
                url: p.imageUrl || p.url,
                caption: formatCleanPhotoName(p.caption),
                userId: p.userId,
                canDelete: Number(p.userId) === Number(currentUser?.id),
                author:
                  p.uploader?.name ||
                  (Number(p.userId) === Number(currentUser?.id) ? currentUser?.name || 'You' : 'Crew Member'),
                createdAt: p.createdAt,
                isCloudinary: true,
              }))
            )
          }
        }
      } catch {}
    }
    loadCloudPhotos()
  }, [trip.id, isAcceptedMember])

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('⚠️ Please select an image file (JPG, PNG, WEBP, GIF)')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast('⚠️ Image exceeds 15MB file size limit')
      return
    }
    setSelectedPhotoFile(file)
    if (!photoCaptionInput.trim()) {
      setPhotoCaptionInput(formatCleanPhotoName(file.name))
    }
    const reader = new FileReader()
    reader.onload = () => {
      setPhotoPreviewUrl(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const handleUploadPhotoToCloudinary = async (e) => {
    e?.preventDefault()
    if (!selectedPhotoFile) {
      showToast('⚠️ Please select a photograph from your device')
      return
    }

    const finalCaption = photoCaptionInput.trim() || formatCleanPhotoName(selectedPhotoFile.name)
    setIsPhotoUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', selectedPhotoFile)
      formData.append('caption', finalCaption)
      formData.append('tripCode', trip.code)

      const API_URL = import.meta.env.VITE_API_URL
        ? import.meta.env.VITE_API_URL.replace('/api/auth', '')
        : 'http://localhost:5000'

      const token = localStorage.getItem('ghummakad_token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      try {
        const csrfRes = await fetch(`${API_URL}/api/auth/csrf-token`, { credentials: 'include' })
        if (csrfRes.ok) {
          const { csrfToken } = await csrfRes.json()
          if (csrfToken) headers['x-csrf-token'] = csrfToken
        }
      } catch {}

      const uploadEndpoint = isNumericTripId(trip)
        ? `${API_URL}/api/trip-photos/trips/${trip.id}/photos`
        : `${API_URL}/api/trip-photos/upload`

      const response = await fetch(uploadEndpoint, {
        method: 'POST',
        headers,
        body: formData,
        credentials: 'include',
      })

      if (!response.ok) {
        throw new Error(`Upload failed with HTTP ${response.status}`)
      }

      const data = await response.json()
      const photoUrl = data.photo?.imageUrl || data.url
      const photoId = data.photo?.id || data.publicId || `photo-${Date.now()}`
      if (photoUrl) {
        const newPhotoItem = {
          id: photoId,
          url: photoUrl,
          caption: formatCleanPhotoName(data.photo?.caption || finalCaption),
          userId: currentUser?.id,
          canDelete: true,
          author: currentUser?.name || 'You',
          createdAt: data.photo?.createdAt || new Date().toISOString(),
          isCloudinary: true,
        }
        setPhotos((prev) => [newPhotoItem, ...prev])
        window.dispatchEvent(new CustomEvent('ghummakad-photos-updated'))
        showToast('✓ Photograph uploaded successfully!')
        setShowAddPhotoModal(false)
        setSelectedPhotoFile(null)
        setPhotoPreviewUrl('')
        setPhotoCaptionInput('')
        return
      }
      throw new Error('No image URL returned from server')
    } catch (err) {
      console.warn('Photo upload network error, using high-res local image:', err)
      // High-res preview fallback so user is never blocked
      if (photoPreviewUrl) {
        const fallbackItem = {
          id: `photo-local-${Date.now()}`,
          url: photoPreviewUrl,
          caption: finalCaption,
          author: currentUser?.name || 'You',
          createdAt: new Date().toISOString(),
          isCloudinary: false,
        }
        setPhotos((prev) => [fallbackItem, ...prev])
        showToast('✓ Photograph added to expedition gallery!')
        setShowAddPhotoModal(false)
        setSelectedPhotoFile(null)
        setPhotoPreviewUrl('')
        setPhotoCaptionInput('')
      } else {
        showToast(`⚠️ Upload failed: ${err.message}`)
      }
    } finally {
      setIsPhotoUploading(false)
    }
  }

  const handleDeletePhoto = async (photoId) => {
    if (!await confirm({ title: 'Delete this photo?', message: 'This photo will be removed from the expedition gallery.', confirmLabel: 'Delete photo' })) return
    const targetPhoto = photos.find((p) => p.id === photoId)
    const canDelete = targetPhoto
      ? (targetPhoto.canDelete !== undefined
          ? targetPhoto.canDelete
          : (currentUser?.id && targetPhoto.userId && Number(targetPhoto.userId) === Number(currentUser.id)) ||
            targetPhoto.author === 'You' ||
            (currentUser?.name && targetPhoto.author === currentUser.name))
      : false

    if (!canDelete) {
      showToast('Only the user who posted this photo can delete it.')
      return
    }

    if (isNumericTripId(trip) && Number.isInteger(Number(photoId))) {
      try {
        const API_URL = import.meta.env.VITE_API_URL
          ? import.meta.env.VITE_API_URL.replace('/api/auth', '')
          : 'http://localhost:5000'
        const token = localStorage.getItem('ghummakad_token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const csrfRes = await fetch(`${API_URL}/api/auth/csrf-token`, { credentials: 'include' })
        if (csrfRes.ok) {
          const { csrfToken } = await csrfRes.json()
          if (csrfToken) headers['x-csrf-token'] = csrfToken
        }
        const res = await fetch(`${API_URL}/api/trip-photos/${photoId}`, {
          method: 'DELETE',
          headers,
          credentials: 'include',
        })
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}))
          showToast(errData.message || errData.error || 'Only the uploader can delete this photo.')
          return
        }
      } catch {
        showToast('Could not delete photo from server. Please try again.')
        return
      }
    }
    setPhotos((prev) => prev.filter((p) => p.id !== photoId))
    window.dispatchEvent(new CustomEvent('ghummakad-photos-updated'))
    showToast('Photograph removed from gallery.')
  }

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(scopedKey(`ghummakad_join_status_${trip.code}`, currentUser), joinStatus)
      localStorage.setItem(`ghummakad_pending_requests_${trip.code}`, JSON.stringify(pendingRequests))
      localStorage.setItem(`ghummakad_active_crew_${trip.code}`, JSON.stringify(activeCrew))
      localStorage.setItem(`ghummakad_itinerary_${trip.code}`, JSON.stringify(itineraryStages))
      localStorage.setItem(`ghummakad_expenses_${trip.code}`, JSON.stringify(expenses))
      localStorage.setItem(`ghummakad_settlements_${trip.code}`, JSON.stringify(settlements))
      localStorage.setItem(`ghummakad_budget_${trip.code}`, JSON.stringify(budgetPlan))
      localStorage.setItem(`ghummakad_docs_${trip.code}`, JSON.stringify(documents))
      localStorage.setItem(`ghummakad_chat_${trip.code}`, JSON.stringify(chatMessages))
      localStorage.setItem(`ghummakad_photos_${trip.code}`, JSON.stringify(photos))
      if (aiTripData) {
        localStorage.setItem(`ghummakad_ai_trip_${trip.code}`, JSON.stringify(aiTripData))
      }
    } catch { }
  }, [joinStatus, pendingRequests, activeCrew, itineraryStages, expenses, settlements, budgetPlan, documents, chatMessages, photos, aiTripData, trip.code])

  const showToast = (msg) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(''), 3500)
  }

  const handleCopyCode = () => {
    navigator.clipboard.writeText(trip.code)
    setCopied(true)
    showToast(`Trip Code #${trip.code} copied to clipboard!`)
    setTimeout(() => setCopied(false), 2500)
  }

  // Model A Action: Explorer sends a request to join this trip
  const handleSendJoinRequest = () => {
    setJoinStatus('pending')
    sendJoinRequest(trip, '', currentUser)
    showToast(`Request sent to host ${trip.organizer}! Check notifications for updates.`)
  }

  // Model B Action: Creator accepts a persisted join request.
  const handleAcceptApplicant = async (applicant) => {
    const result = await acceptJoinRequest(trip.id, applicant.id, applicant.applicantUserId || applicant.userId)
    if (result?.error) {
      showToast(result.error)
      return false
    }
    setPendingRequests((prev) => prev.map((request) =>
      String(request.id) === String(applicant.id) ? { ...request, status: 'accepted' } : request
    ))
    setActiveCrew((prev) => [
      ...prev,
      {
        userId: applicant.applicantUserId || applicant.userId,
        name: applicant.name || applicant.applicantName,
        role: applicant.role || 'Confirmed Explorer',
        avatar: applicant.avatar || applicant.applicantAvatar || 'E',
      },
    ])
    adjustTripMemberCount(trip.code, 1)
    showToast(`Accepted ${applicant.name || applicant.applicantName} into the Expedition Crew!`)
    return true
  }

  const handleLeaveCurrentTrip = async () => {
    if (isHost) return
    if (!await confirm({ title: 'Leave this trip?', message: `You will leave ${trip.title}, and your spot will reopen for others.`, confirmLabel: 'Leave trip' })) return
    try {
      await leaveTrip(trip, currentUser)
      setJoinStatus('not_requested')
      setActiveCrew((prev) =>
        prev.filter(
          (m) =>
            m.name !== currentUser?.name &&
            m.name !== 'You' &&
            String(m.userId) !== String(currentUser?.id)
        )
      )
      showToast(`You have left ${trip.title}. Spot reopened on Community.`)
      navigate('/community')
    } catch (err) {
      showToast(err.message || 'Unable to leave trip')
    }
  }

  // Model B Action: Creator declines a persisted join request.
  const handleDeclineApplicant = async (applicantId, name, applicantUserId = null) => {
    const result = await rejectJoinRequest(trip.id, applicantId, applicantUserId)
    if (result?.error) {
      showToast(result.error)
      return false
    }
    setPendingRequests((prev) => prev.map((request) =>
      String(request.id) === String(applicantId) ? { ...request, status: 'declined' } : request
    ))
    showToast(`Declined join request from ${name}.`)
    return true
  }

  // Handle Send Chat Message (REAL CONVERSATION ONLY — NO FAKE BOT REPLIES)
  const handleSendMessage = (e) => {
    e?.preventDefault()
    if (!chatInput.trim()) return

    const text = chatInput.trim()
    const isMeHost = roleMode === 'creator'
    const nowIso = new Date().toISOString()
    const newMsg = {
      id: `c-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sender: 'You',
      senderRole: isMeHost ? 'Expedition Host' : 'Joined Explorer',
      avatar: (currentUser?.name || 'Y').charAt(0).toUpperCase(),
      text,
      createdAt: nowIso,
      time: new Date(nowIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isHost: isMeHost,
      senderId: currentUser?.id || currentUser?.email || 'me',
    }

    setChatMessages((prev) => [...prev, newMsg])
    setChatInput('')

    const roomKey = isNumericTripId(trip) ? String(trip.id) : trip.code
    chatSocketService.sendGroupMessage(roomKey, text, currentUser, newMsg.id)
  }

  // Normalized crew roster for expense splitting (Current User + Active Crew + Historical Payers)
  const expenseCrewMembers = useMemo(() => {
    const map = new Map()
    const myId = currentUser?.id || 'user-you'
    const myName = currentUser?.name || 'You'
    map.set(String(myId), { userId: myId, name: myName, email: currentUser?.email || null, isSelf: true })

    activeCrew.forEach((m, idx) => {
      const mId = m.userId || m.id || `crew-${idx + 1}`
      const rawName = (m.name || `Crew ${idx + 1}`).trim()
      const mName = rawName.toLowerCase() === 'you' || rawName.toLowerCase() === 'you (host)' ? myName : rawName
      const existingByName = [...map.values()].find(
        (entry) => entry.name.toLowerCase() === mName.toLowerCase()
      )
      if (!existingByName) {
        map.set(String(mId), { userId: mId, name: mName, email: m.email || null, isSelf: false })
      }
    })

    // Ensure any historical payer names map cleanly without duplicating the logged-in user
    expenses.forEach((exp) => {
      const rawPayer = typeof exp.paidBy === 'object' ? exp.paidBy?.name : exp.paidBy
      if (!rawPayer) return
      const payerName =
        rawPayer.toLowerCase().trim() === 'you' || rawPayer.toLowerCase().trim() === 'you (host)'
          ? myName
          : rawPayer.trim()
      const exists = [...map.values()].some((entry) => entry.name.toLowerCase() === payerName.toLowerCase())
      if (!exists) {
        const pId = (typeof exp.paidBy === 'object' ? exp.paidBy?.id : null) || `payer-${payerName.toLowerCase().replace(/\s+/g, '-')}`
        map.set(String(pId), { userId: pId, name: payerName, email: null, isSelf: false })
      }
    })

    return [...map.values()]
  }, [currentUser, activeCrew, expenses])

  // Sync expenses & settlements from Backend REST + Socket.IO when trip is a numeric DB trip
  const refreshBackendExpenses = async () => {
    if (!isNumericTripId(trip)) return
    const data = await expenseService.fetchAllFromBackend(trip.id)
    if (data) {
      setUseBackendExpenses(true)
      setExpenses(
        data.expenses.map((e) => ({
          id: e.id,
          title: e.title,
          amount: Number(e.amount),
          splitType: e.splitType || 'equal',
          paidBy: e.payer?.name || e.paidByUser?.name || `User ${e.paidBy}`,
          paidById: e.paidBy,
          date: e.date || (e.createdAt ? String(e.createdAt).split('T')[0] : ''),
          category: e.category || 'General',
          participants: (e.ExpenseMembers || e.members || []).map((m) => ({
            userId: m.userId,
            name: m.user?.name || `User ${m.userId}`,
            shareAmount: Number(m.shareAmount),
          })),
        }))
      )
      setSettlements(data.settlements || [])
      setBackendFinancials({
        balances: data.balances || [],
        suggestedSettlements: data.suggestedSettlements || [],
      })
    }
  }

  useEffect(() => {
    refreshBackendExpenses()
  }, [trip.id])

  useEffect(() => {
    const handleExpenseEvent = (e) => {
      const detail = e?.detail
      if (detail?.notification?.message && detail?.actorUserId !== currentUser?.id) {
        showToast(detail.notification.message)
      }
      if (isNumericTripId(trip)) {
        refreshBackendExpenses()
      }
    }
    const handleStorageEvent = (e) => {
      if (e.key === `ghummakad_expenses_${trip.code}`) {
        try {
          if (e.newValue) setExpenses(JSON.parse(e.newValue))
        } catch {}
      }
      if (e.key === `ghummakad_settlements_${trip.code}`) {
        try {
          if (e.newValue) setSettlements(JSON.parse(e.newValue))
        } catch {}
      }
    }
    window.addEventListener('ghummakad-expense-update', handleExpenseEvent)
    window.addEventListener('storage', handleStorageEvent)
    return () => {
      window.removeEventListener('ghummakad-expense-update', handleExpenseEvent)
      window.removeEventListener('storage', handleStorageEvent)
    }
  }, [trip.id, trip.code, currentUser?.id])

  const openAddExpenseModal = () => {
    const allIds = expenseCrewMembers.map((m) => String(m.userId))
    const initialCustom = {}
    expenseCrewMembers.forEach((m) => {
      initialCustom[String(m.userId)] = ''
    })
    setExpenseFormError('')
    setNewExpense({
      title: '',
      amount: '',
      paidBy: currentUser?.name || 'You',
      category: 'General',
      splitType: 'equal',
      participants: allIds,
      customSplits: initialCustom,
    })
    setShowAddExpenseModal(true)
  }

  // Handle Add New Expense (Equal & Custom Split + Backend/Local sync)
  const handleAddExpenseSubmit = async (e) => {
    e.preventDefault()
    setExpenseFormError('')
    const title = newExpense.title.trim()
    const totalAmount = Number(newExpense.amount)
    if (!title || !Number.isFinite(totalAmount) || totalAmount <= 0) {
      setExpenseFormError('Please enter a valid expense title and positive amount.')
      return
    }

    const totalCents = Math.round(totalAmount * 100)
    let shareRecords = []

    if (newExpense.splitType === 'equal') {
      const selectedIds = newExpense.participants.length > 0
        ? newExpense.participants
        : expenseCrewMembers.map((m) => String(m.userId))
      if (selectedIds.length === 0) {
        setExpenseFormError('Select at least one participant for an equal split.')
        return
      }
      const baseShare = Math.floor(totalCents / selectedIds.length)
      const extraCents = totalCents % selectedIds.length
      shareRecords = selectedIds.map((uid, idx) => {
        const member = expenseCrewMembers.find((m) => String(m.userId) === String(uid))
        return {
          userId: member?.userId ?? uid,
          name: member?.name || 'Explorer',
          shareAmount: (baseShare + (idx < extraCents ? 1 : 0)) / 100,
        }
      })
    } else {
      const entries = Object.entries(newExpense.customSplits || {})
        .map(([uid, val]) => ({ uid, amount: Number(val) }))
        .filter((item) => Number.isFinite(item.amount) && item.amount > 0)
      if (entries.length === 0) {
        setExpenseFormError('Enter split amounts for at least one participant.')
        return
      }
      const splitCents = entries.reduce((acc, item) => acc + Math.round(item.amount * 100), 0)
      if (splitCents !== totalCents) {
        setExpenseFormError(
          `Custom split total (₹${(splitCents / 100).toFixed(2)}) must equal expense total (₹${totalAmount.toFixed(2)}).`
        )
        return
      }
      shareRecords = entries.map((item) => {
        const member = expenseCrewMembers.find((m) => String(m.userId) === String(item.uid))
        return {
          userId: member?.userId ?? item.uid,
          name: member?.name || 'Explorer',
          shareAmount: Math.round(item.amount * 100) / 100,
        }
      })
    }

    // Attempt backend persistence if on a numeric DB trip
    if (useBackendExpenses && isNumericTripId(trip)) {
      try {
        const backendPayload = {
          title,
          amount: totalAmount,
          splitType: newExpense.splitType,
          ...(newExpense.splitType === 'equal'
            ? { participants: shareRecords.map((s) => Number(s.userId)).filter((n) => Number.isInteger(n) && n > 0) }
            : {
                splits: shareRecords.map((s) => ({
                  userId: Number(s.userId),
                  amount: s.shareAmount,
                })),
              }),
        }
        await expenseService.addExpenseBackend(trip.id, backendPayload)
        setShowAddExpenseModal(false)
        showToast(`Expense saved to cloud: ₹${totalAmount.toLocaleString()}`)
        return
      } catch (err) {
        setExpenseFormError(err.message || 'Failed to save expense to server')
        return
      }
    }

    // Local / Demo Trip Persistence
    const payerMember = expenseCrewMembers.find(
      (m) => m.name === newExpense.paidBy || (newExpense.paidBy === 'You' && m.isSelf)
    )
    const added = {
      id: `exp-${Date.now()}`,
      title,
      amount: totalAmount,
      splitType: newExpense.splitType,
      paidBy: payerMember?.name || newExpense.paidBy,
      paidById: payerMember?.userId || currentUser?.id || 'user-you',
      date: new Date().toISOString().split('T')[0],
      category: newExpense.category,
      participants: shareRecords,
    }
    setExpenses((prev) => [added, ...prev])
    setShowAddExpenseModal(false)
    showToast(`Expense added (${newExpense.splitType} split): ₹${added.amount.toLocaleString()}`)
  }

  // Handle Delete Expense (cancels pending settlements just like backend)
  const handleDeleteExpense = async (exp) => {
    if (!await confirm({ title: 'Delete this expense?', message: `Delete “${exp.title}” and reset its pending settlements?`, confirmLabel: 'Delete expense' })) return
    if (useBackendExpenses && isNumericTripId(trip) && Number.isInteger(Number(exp.id))) {
      try {
        await expenseService.deleteExpenseBackend(trip.id, exp.id)
        showToast('Expense deleted and pending settlements reset.')
        return
      } catch (err) {
        showToast(err.message || 'Could not delete expense')
        return
      }
    }
    setExpenses((prev) => prev.filter((item) => item.id !== exp.id))
    setSettlements((prev) =>
      prev.map((s) => (s.status === 'pending' ? { ...s, status: 'rejected' } : s))
    )
    showToast('Expense deleted and pending settlements reset.')
  }

  // Identity matcher for expense permissions (supports both numeric DB IDs and demo names/'You')
  const isCurrentUserIdentity = (id, name) => {
    if (id !== undefined && id !== null && currentUser?.id !== undefined && currentUser?.id !== null) {
      if (String(id) === String(currentUser.id)) return true
    }
    const n = (name || '').toLowerCase().trim()
    if (!n) return false
    if (n === 'you') return true
    const myName = (currentUser?.name || '').toLowerCase().trim()
    return Boolean(myName && n === myName)
  }

  // Handle Request Settlement ("Mark as Paid" — triggered by the receiver who paid for the expense)
  const handleRequestSettlement = async (suggestion) => {
    const payerId = suggestion.payer?.id ?? suggestion.from
    const receiverId = suggestion.receiver?.id ?? suggestion.to
    const amount = Number(suggestion.amount)

    if (useBackendExpenses && isNumericTripId(trip)) {
      try {
        await expenseService.requestSettlementBackend(trip.id, { payerId, receiverId, amount })
        showToast(`Marked ₹${amount.toLocaleString()} as paid and updated balances.`)
        return
      } catch (err) {
        showToast(err.message || 'Could not record payment')
        return
      }
    }

    const now = new Date().toISOString()
    const newSettlement = {
      id: `settle-${Date.now()}`,
      payer: { id: payerId, name: suggestion.payer?.name || suggestion.fromName },
      receiver: { id: receiverId, name: suggestion.receiver?.name || suggestion.toName },
      payerId,
      receiverId,
      amount,
      status: 'completed',
      clearedAt: now,
      confirmedAt: now,
      createdAt: now,
    }
    setSettlements((prev) => [newSettlement, ...prev])
    showToast(`Marked ₹${amount.toLocaleString()} received from ${newSettlement.payer.name}. Balances updated!`)
  }

  // Handle Confirm / Reject Settlement
  const handleRespondSettlement = async (settlement, accept) => {
    if (useBackendExpenses && isNumericTripId(trip) && Number.isInteger(Number(settlement.id))) {
      try {
        await expenseService.respondSettlementBackend(trip.id, settlement.id, accept)
        showToast(accept ? 'Payment confirmed and balances updated!' : 'Payment rejected.')
        return
      } catch (err) {
        showToast(err.message || 'Could not update settlement')
        return
      }
    }

    setSettlements((prev) =>
      prev.map((s) =>
        s.id === settlement.id
          ? {
              ...s,
              status: accept ? 'completed' : 'rejected',
              clearedAt: accept ? new Date().toISOString() : null,
              confirmedAt: accept ? new Date().toISOString() : null,
            }
          : s
      )
    )
    showToast(accept ? 'Payment confirmed and balances updated!' : 'Payment rejected.')
  }

  // Handle Real Cloud Upload Document (Cloudinary + PostgreSQL)
  const handleUploadDocSubmit = async (e) => {
    e.preventDefault()
    setDocUploadError('')
    if (!newDoc.title.trim()) {
      setDocUploadError('Please enter a document title.')
      return
    }
    if (!docFile) {
      setDocUploadError('Please select a file to upload.')
      return
    }
    if (docFile.size > 20 * 1024 * 1024) {
      setDocUploadError('File size must be under 20 MB.')
      return
    }

    setIsUploadingDoc(true)
    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
      const session = await verifyOrRefreshSession()
      if (!session.authenticated) {
        throw new Error('Your session has expired. Please sign in again to upload documents.')
      }

      const formData = new FormData()
      formData.append('file', docFile)
      formData.append('title', newDoc.title.trim())
      formData.append('description', newDoc.category)

      const uploadUrl = isNumericTripId(trip)
        ? `${backendUrl}/api/document/trips/upload-doc/${trip.id}`
        : `${backendUrl}/api/document/upload-cloud`
      const uploadDocument = async () => {
        const headers = {}
        const token = localStorage.getItem('ghummakad_token')
        if (token) headers.Authorization = `Bearer ${token}`

        try {
          const csrfRes = await fetch(`${backendUrl}/api/auth/csrf-token`, { credentials: 'include' })
          if (csrfRes.ok) {
            const { csrfToken } = await csrfRes.json()
            if (csrfToken) headers['x-csrf-token'] = csrfToken
          }
        } catch {}

        return fetch(uploadUrl, {
          method: 'POST',
          headers,
          body: formData,
          credentials: 'include',
        })
      }

      let res = await uploadDocument()
      if (res.status === 401) {
        const refreshedSession = await verifyOrRefreshSession()
        if (!refreshedSession.authenticated) {
          throw new Error('Your session has expired. Please sign in again to upload documents.')
        }
        res = await uploadDocument()
      }

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(
          data.message || data.error || (res.status === 401 ? 'Please sign in to upload documents to cloud storage.' : 'Cloud upload failed.')
        )
      }

      const uploadedUrl = data.newDoc?.fileUrl || data.fileUrl
      if (!uploadedUrl) {
        throw new Error('Cloud storage did not return a file URL. Please try uploading again.')
      }
      const sizeStr =
        docFile.size >= 1024 * 1024
          ? `${(docFile.size / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.max(1, Math.round(docFile.size / 1024))} KB`

      const added = {
        id: data.newDoc?.id || `doc-${Date.now()}`,
        title: newDoc.title.trim(),
        category: newDoc.category,
        fileUrl: uploadedUrl,
        fileName: data.fileName || docFile?.name || newDoc.title.trim(),
        mimeType: docFile?.type || '',
        size: sizeStr,
        uploadedBy: currentUser?.name || 'You',
        date: new Date().toLocaleDateString(),
        userId: currentUser?.id,
      }

      setDocuments((prev) => [added, ...prev])
      setShowUploadDocModal(false)
      setNewDoc({ title: '', category: 'Government Permit', fileName: '' })
      setDocFile(null)
      showToast(`Uploaded to cloud: ${added.title}`)
    } catch (err) {
      setDocUploadError(err.message || 'Upload failed. Please try again.')
    } finally {
      setIsUploadingDoc(false)
    }
  }

  const handleDeleteDoc = async (doc) => {
    if (!await confirm({ title: 'Delete this document?', message: `“${doc.title}” will be removed from the shared document vault.`, confirmLabel: 'Delete document' })) return
    if (isNumericTripId(trip) && Number.isInteger(Number(doc.id))) {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
        const token = localStorage.getItem('ghummakad_token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const res = await fetch(`${backendUrl}/api/document/docs/${doc.id}`, {
          method: 'DELETE',
          headers,
          credentials: 'include',
        })
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}))
          showToast(errData.message || 'Unable to delete document')
          return
        }
      } catch {
        showToast('Failed to delete document from server')
        return
      }
    }
    setDocuments((prev) => prev.filter((item) => item.id !== doc.id))
    showToast(`Deleted: ${doc.title}`)
  }

  // Handle Add Itinerary Stage
  const handleAddStageSubmit = (e) => {
    e.preventDefault()
    if (!newStage.title.trim()) return
    const added = {
      ...newStage,
    }
    setItineraryStages((prev) => [...prev, added])
    setShowAddStageModal(false)
    setNewStage({
      day: `Day ${itineraryStages.length + 2}`,
      title: '',
      desc: '',
      time: '08:00 AM – 04:00 PM',
      milestone: 'Planned Milestone',
    })
    showToast(`New itinerary stage added: ${added.day}`)
  }

  // Expense & Financial Balance calculations (mirrors backend calculateGroupBalances)
  const totalExpenseCost = useMemo(() => {
    return expenses.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0)
  }, [expenses])
  const crewCount = expenseCrewMembers.length || 1
  const perPersonCost = Math.round(totalExpenseCost / crewCount)

  const tripFinancials = useMemo(() => {
    if (useBackendExpenses && backendFinancials) {
      return backendFinancials
    }
    return computeLocalTripFinancials(expenseCrewMembers, expenses, settlements)
  }, [useBackendExpenses, backendFinancials, expenseCrewMembers, expenses, settlements])

  const myBalanceEntry = useMemo(() => {
    const myId = String(currentUser?.id || 'user-you')
    const myName = (currentUser?.name || 'You').toLowerCase()
    return (
      tripFinancials.balances.find(
        (b) => String(b.userId) === myId || (b.name && b.name.toLowerCase() === myName)
      ) || { totalPaid: 0, totalOwed: 0, balance: 0 }
    )
  }, [tripFinancials.balances, currentUser])

  return (
    <div className="min-h-screen bg-[#FDF0D5] text-[#1A1816] font-sans selection:bg-[#C1121F] selection:text-[#FDF0D5] flex flex-col justify-between overflow-x-hidden">
      {/* ─── DOCK NAVBAR ─── */}
      <NavbarDock />

      {/* ─── AMBIENT BACKGROUND GLOW ─── */}
      <div className="fixed top-0 right-1/4 w-[500px] h-[350px] bg-gradient-to-br from-[#C1121F]/10 via-[#F5E5C9]/50 to-transparent rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-0 left-10 w-[400px] h-[400px] bg-gradient-to-tl from-[#C1121F]/8 via-[#FDF0D5] to-transparent rounded-full blur-[130px] pointer-events-none z-0" />

      {/* ─── FLOATING TOAST NOTIFICATION ─── */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#1A1816] text-[#FDF0D5] px-4 py-2.5 rounded-2xl shadow-2xl border border-[#F5B82E]/40 flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-300">
          <Sparkles className="w-4 h-4 text-[#F5B82E]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── MAIN EXPEDITION WORKSPACE ─── */}
      <div className="relative z-10 max-w-[1560px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-24 flex flex-col gap-5">

        {/* TOP STATUS BAR: BACK BUTTON, ROLE SWITCHER, STATUS BADGE & CODE */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white/70 backdrop-blur-md p-3 sm:p-3.5 rounded-2xl sm:rounded-3xl border border-[#C1121F]/15 shadow-2xs">

          <div className="flex items-center gap-2.5">
            {/* Back to Dashboard */}
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-[#FFF7E8] border border-[#C1121F]/20 text-[#1A1816] font-bold text-xs tracking-wide shadow-2xs hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
          </div>

          {/* Right Status Badges & 6-Digit Trip Code with Copy */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            {isCompleted && (
              <span className="px-3 py-1.5 rounded-full bg-amber-600 text-white font-bold text-xs flex items-center gap-1 shadow-2xs">
                <Star className="w-3.5 h-3.5 fill-white" />
                <span>Completed Voyage</span>
              </span>
            )}

            {/* Host-Only Public (Community) vs Private Toggle */}
            {isHost && !isCompleted && (
              <button
                type="button"
                onClick={handleToggleTripVisibility}
                disabled={tripHasStarted}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold shadow-2xs transition-all ${
                  tripHasStarted
                    ? 'bg-stone-100 text-[#1A1816]/65 border-[#1A1816]/15 cursor-not-allowed'
                    : isPublicTrip
                    ? 'bg-[#C1121F] text-[#FDF0D5] border-[#C1121F] hover:bg-[#9E1B32] cursor-pointer hover:scale-105 active:scale-95'
                    : 'bg-white text-[#1A1816] border-[#C1121F]/25 hover:bg-[#FAF0DC] cursor-pointer hover:scale-105 active:scale-95'
                }`}
                title={
                  tripHasStarted
                    ? 'Trip has already started — stays Private forever with its final crew.'
                    : isPublicTrip
                    ? 'Published on Community page — any explorer can discover and request to join. Click to switch to Private (Invite Code only).'
                    : 'Private (Invite Code only) — share the trip code so friends can request to join. Click to publish to Community.'
                }
              >
                {tripHasStarted ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-[#1A1816]/60" />
                    <span>Private · Started</span>
                  </>
                ) : isPublicTrip ? (
                  <>
                    <Globe className="w-3.5 h-3.5" />
                    <span>Public · Community</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-[#C1121F]" />
                    <span>Private · Code Only</span>
                  </>
                )}
              </button>
            )}

            {/* Exactly displays the 6-digit trip code entered by user */}
            {isHost && (
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#C1121F]/25 shadow-2xs text-xs font-mono font-bold text-[#1A1816] cursor-pointer hover:border-[#C1121F]/50 transition-all hover:scale-105 active:scale-95"
                title="Copy 6-digit trip invite code"
              >
                <Key className="w-3.5 h-3.5 text-[#C1121F]" />
                <span className="text-[#C1121F] tracking-wider">{trip.code}</span>
                {copied ? <Check className="w-3 h-3 text-emerald-600 stroke-[3]" /> : <Share2 className="w-3 h-3 text-[#1A1816]/60" />}
              </button>
            )}
          </div>
        </div>

        {/* ─── WORKSPACE LAYOUT: COLLAPSIBLE SIDEBAR + MAIN FEATURE VIEW ─── */}
        <div className="flex flex-col lg:flex-row items-stretch gap-5">

          {/* ══════════════════════════════════════════════════════════════
              COLLAPSIBLE LUXURY SIDEBAR
             ══════════════════════════════════════════════════════════════ */}
          <aside
            className={`transition-[width] duration-300 ease-in-out shrink-0 w-full rounded-3xl p-3.5 sm:p-4 border shadow-sm flex flex-col justify-between overflow-hidden ${sidebarCollapsed ? 'lg:w-[96px]' : 'lg:w-[260px] xl:w-[275px]'
              }`}
            style={{
              background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
              borderColor: 'rgba(193, 18, 31, 0.20)',
              boxShadow: '0 12px 30px -10px rgba(120, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
            }}
          >
            <div>
              {/* Sidebar Header Title & Toggle */}
              <div className={`h-12 pb-3 border-b border-[#1A1816]/10 mb-3 flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'}`}>
                {!sidebarCollapsed && (
                  <div className="min-w-0">
                    <h2 className="font-brand font-black text-xs uppercase tracking-wider text-[#C1121F] truncate">
                      {isCompleted ? 'Archive Console' : 'Expedition Suite'}
                    </h2>
                    <p className="text-[10px] text-[#1A1816]/60 font-medium truncate">
                      {isCompleted ? 'Completed Trip Records' : 'Active Planning Tools'}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[#C1121F] hover:bg-[#C1121F]/10 transition-colors cursor-pointer shrink-0"
                  title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
                >
                  {sidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-4 h-4" />}
                </button>
              </div>

              {/* Navigation Options List */}
              <nav className="space-y-1.5">
                {sidebarTabs.map((tab) => {
                  const Icon = tab.icon
                  const isActive = activeTab === tab.id

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-2xl transition-colors cursor-pointer text-left ${isActive
                        ? 'bg-[#C1121F] text-[#FDF0D5] shadow-xs'
                        : 'bg-white/70 hover:bg-white text-[#1A1816]/80 hover:text-[#1A1816] border border-transparent hover:border-[#C1121F]/15'
                        } ${sidebarCollapsed ? 'justify-center px-0' : 'justify-start'}`}
                      title={`${tab.name} — ${tab.desc}`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isActive
                          ? 'bg-white/15 text-[#FDF0D5]'
                          : 'bg-[#C1121F]/10 text-[#C1121F]'
                          }`}
                      >
                        <Icon className={sidebarCollapsed ? 'w-5 h-5' : 'w-4 h-4'} />
                      </div>

                      {!sidebarCollapsed && (
                        <div className="overflow-hidden leading-tight">
                          <p className={`font-bold text-xs truncate ${isActive ? 'text-[#FDF0D5]' : 'text-[#1A1816]'}`}>
                            {tab.name}
                          </p>
                          <p className={`text-[10px] truncate ${isActive ? 'text-[#FDF0D5]/75' : 'text-[#1A1816]/60'}`}>
                            {tab.desc}
                          </p>
                        </div>
                      )}
                    </button>
                  )
                })}
              </nav>
            </div>

          </aside>

          {/* ══════════════════════════════════════════════════════════════
              MAIN FEATURE VIEWPORT (SWITCHES WITH ACTIVE SIDEBAR TAB)
             ══════════════════════════════════════════════════════════════ */}
          <main className="flex-1 w-full min-w-0">
            {activeTab === 'overview' && !isCompleted && (
              <TripOverviewTab
                trip={trip}
                isHost={isHost}
                joinStatus={joinStatus}
                handleOpenHostChat={handleOpenHostChat}
                handleSendJoinRequest={handleSendJoinRequest}
                handleLeaveCurrentTrip={handleLeaveCurrentTrip}
                setActiveTab={setActiveTab}
                activeCrew={activeCrew}
                itineraryStages={itineraryStages}
                perPersonCost={perPersonCost}
                totalExpenseCost={totalExpenseCost}
                crewCount={crewCount}
                isEqualSplit={isEqualSplit}
                setIsEqualSplit={setIsEqualSplit}
                photos={photos}
              />
            )}

            {activeTab === 'itinerary' && !isCompleted && isAcceptedMember && (
              <TripItineraryTab
                trip={trip}
                isHost={isHost}
                aiTripData={aiTripData}
                setAiTripData={setAiTripData}
                itineraryStages={itineraryStages}
                setItineraryStages={setItineraryStages}
                showAddStageModal={showAddStageModal}
                setShowAddStageModal={setShowAddStageModal}
                newStage={newStage}
                setNewStage={setNewStage}
                handleAddStageSubmit={handleAddStageSubmit}
                setActiveTab={setActiveTab}
                showToast={showToast}
              />
            )}

            {activeTab === 'budget' && !isCompleted && isAcceptedMember && (
              <TripBudgetTab
                trip={trip}
                isHost={isHost}
                aiTripData={aiTripData}
                setAiTripData={setAiTripData}
                budgetPlan={budgetPlan}
                setBudgetPlan={setBudgetPlan}
                totalExpenseCost={totalExpenseCost}
                expenses={expenses}
                newBudgetCat={newBudgetCat}
                setNewBudgetCat={setNewBudgetCat}
                showToast={showToast}
              />
            )}

            {activeTab === 'stays' && !isCompleted && isAcceptedMember && (
              <div className="rounded-3xl p-8 sm:p-12 border border-[#C1121F]/20 bg-white/80 text-center shadow-sm">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#C1121F]/10 border border-[#C1121F]/20 flex items-center justify-center text-[#C1121F] text-2xl">
                  🚧
                </div>
                <h2 className="mt-4 text-xl sm:text-2xl font-extrabold text-[#1A1816]">
                  Stays & Transit
                </h2>
                <p className="mt-2 text-sm text-[#1A1816]/65 font-medium">
                  This feature is in development. Coming soon — stay tuned!
                </p>
              </div>
            )}

            {activeTab === 'packing' && !isCompleted && isAcceptedMember && (
              <div className="ai-studio-root">
                <SmartPackingAssistant
                  isHost={isHost}
                  currentTrip={
                    aiTripData || {
                      id: trip.id || trip.code,
                      destination: trip.destination || trip.title,
                      origin: trip.startingLocation || 'New Delhi, India',
                      durationDays: Number(trip.totalDays || trip.durationDays) || 4,
                      travelGroup: `${crewCount || 2} Travelers`,
                      monthOrDates: trip.startDate || 'Upcoming Month',
                    }
                  }
                  onTripUpdated={(updated) => setAiTripData(updated)}
                />
              </div>
            )}

            {activeTab === 'chat' && (
              <TripChatTab
                trip={trip}
                isAcceptedMember={isAcceptedMember}
                isCompleted={isCompleted}
                activeCrew={activeCrew}
                chatMessages={chatMessages}
                currentUser={currentUser}
                roleMode={roleMode}
                chatInput={chatInput}
                setChatInput={setChatInput}
                handleSendMessage={handleSendMessage}
              />
            )}

            {activeTab === 'expenses' && isAcceptedMember && (
              <TripExpensesTab
                useBackendExpenses={useBackendExpenses}
                openAddExpenseModal={openAddExpenseModal}
                totalExpenseCost={totalExpenseCost}
                expenses={expenses}
                perPersonCost={perPersonCost}
                crewCount={crewCount}
                myBalanceEntry={myBalanceEntry}
                tripFinancials={tripFinancials}
                settlements={settlements}
                expenseSubTab={expenseSubTab}
                setExpenseSubTab={setExpenseSubTab}
                isCurrentUserIdentity={isCurrentUserIdentity}
                handleDeleteExpense={handleDeleteExpense}
                handleRespondSettlement={handleRespondSettlement}
                handleRequestSettlement={handleRequestSettlement}
                showAddExpenseModal={showAddExpenseModal}
                setShowAddExpenseModal={setShowAddExpenseModal}
                handleAddExpenseSubmit={handleAddExpenseSubmit}
                expenseFormError={expenseFormError}
                setExpenseFormError={setExpenseFormError}
                newExpense={newExpense}
                setNewExpense={setNewExpense}
                expenseCrewMembers={expenseCrewMembers}
                budgetPlan={budgetPlan}
              />
            )}

            {activeTab === 'documents' && isAcceptedMember && (
              <TripDocumentsTab
                documents={documents}
                isAcceptedMember={isAcceptedMember}
                setShowUploadDocModal={setShowUploadDocModal}
                showUploadDocModal={showUploadDocModal}
                handleUploadDocSubmit={handleUploadDocSubmit}
                handleDeleteDoc={handleDeleteDoc}
                newDoc={newDoc}
                setNewDoc={setNewDoc}
                docFile={docFile}
                setDocFile={setDocFile}
                isUploadingDoc={isUploadingDoc}
                docUploadError={docUploadError}
                setDocUploadError={setDocUploadError}
              />
            )}

            {activeTab === 'photos' && !isCompleted && isAcceptedMember && (
              <TripPhotosTab
                photos={photos}
                isAcceptedMember={isAcceptedMember}
                currentUser={currentUser}
                setShowAddPhotoModal={setShowAddPhotoModal}
                setActiveLightboxPhoto={setActiveLightboxPhoto}
                handleDeletePhoto={handleDeletePhoto}
                showAddPhotoModal={showAddPhotoModal}
                isPhotoUploading={isPhotoUploading}
                setSelectedPhotoFile={setSelectedPhotoFile}
                setPhotoPreviewUrl={setPhotoPreviewUrl}
                handleUploadPhotoToCloudinary={handleUploadPhotoToCloudinary}
                photoPreviewUrl={photoPreviewUrl}
                selectedPhotoFile={selectedPhotoFile}
                handlePhotoSelect={handlePhotoSelect}
                photoCaptionInput={photoCaptionInput}
                setPhotoCaptionInput={setPhotoCaptionInput}
                activeLightboxPhoto={activeLightboxPhoto}
              />
            )}

          </main>
        </div>
      </div>

      {/* 1-ON-1 PRE-JOIN VERIFICATION CHAT MODAL */}
      {showPreJoinChat && activeChatApplicant && (
        <PreJoinChatModal
          isOpen={showPreJoinChat}
          onClose={() => setShowPreJoinChat(false)}
          trip={trip}
          applicant={activeChatApplicant}
          isHost={isHost}
          currentUser={currentUser}
          onAcceptApplicant={handleAcceptApplicant}
          onDeclineApplicant={handleDeclineApplicant}
        />
      )}

      {confirmationDialog}

      {/* FLOATING AI TRIP CO-PILOT BUTTON & DRAWER */}
      {!isCompleted && isAcceptedMember && (
        <>
          <button
            type="button"
            onClick={() => setOpenAiChat(true)}
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#C1121F] via-[#9E1B32] to-[#780000] text-[#FDF0D5] font-brand font-bold text-xs shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer border border-[#F5B82E]/50"
            title="Ask TripFriend AI Co-pilot about this trip"
          >
            <Bot className="w-4 h-4" />
            <span>Trip Co-pilot</span>
          </button>

          <div className="ai-studio-root">
            <TripFriendChat
              isOpen={openAiChat}
              onClose={() => setOpenAiChat(false)}
              currentTrip={
                aiTripData || {
                  destination: trip.destination || trip.title,
                  origin: trip.startingLocation || 'New Delhi, India',
                  durationDays: Number(trip.totalDays || trip.durationDays) || 4,
                  budget: Number(budgetPlan?.totalTarget) || 25000,
                  currency: 'INR',
                  travelGroup: `${crewCount || 2} Travelers`,
                }
              }
              currency={aiTripData?.currency || 'INR'}
            />
          </div>
        </>
      )}

      <Footer />
    </div>
  )
}
