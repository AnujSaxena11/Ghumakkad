import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Compass,
  MapPin,
  Calendar as CalendarIcon,
  Sparkles,
  Clock,
  Plane,
  Bookmark,
  Plus,
  Send,
  Star,
  CheckCircle2,
  Users,
  Copy,
  Check,
  Share2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  ArrowRight,
  Image as ImageIcon,
  Key,
  ShieldCheck,
  AlertCircle,
  XCircle,
  Clock3,
  X,
} from 'lucide-react'
import NavbarDock from '../components/NavbarDock'
import Footer from '../components/Footer'
import CalendarTripWidget from '../components/CalendarTripWidget'
import CodeSlots from '../components/CodeSlots'
import Bookshelf from '../components/Bookshelf'
import PlanTripModal from '../components/PlanTripModal'
import useConfirmDialog from '../hooks/useConfirmDialog'
import {
  getUserJoinedTrips,
  getUserCreatedTrips,
  getUserCompletedTrips,
  fetchUserTripsFromBackend,
  parseTripDates,
  hasTripStarted,
  checkDateOverlap,
  submitCodeJoinRequest,
  cancelJoinRequest,
} from '../services/communityService'
import { requestService } from '../services/requestService'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { confirm, confirmationDialog } = useConfirmDialog()

  // State: Real Authenticated User (from localStorage + verified by /api/auth/me)
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ghummakad_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  // State: Modals
  const [activeModal, setActiveModal] = useState(null) // 'plan' | 'join' | 'view-trip' | 'invalid-code' | null
  const [joinCodeInput, setJoinCodeInput] = useState('')
  const [joinSuccessMsg, setJoinSuccessMsg] = useState('')
  const [joinErrorMsg, setJoinErrorMsg] = useState('')
  const [joinModalTitle, setJoinModalTitle] = useState('Invalid Trip Code')
  const [failedTripCode, setFailedTripCode] = useState('')
  const [newTripDestination, setNewTripDestination] = useState('')
  const [newTripDate, setNewTripDate] = useState('')
  const [newTripDurationDays, setNewTripDurationDays] = useState(7)
  const [newTripMaxTravelers, setNewTripMaxTravelers] = useState(4)
  const [planTripError, setPlanTripError] = useState('')

  // State: CodeSlots for Join Trip
  const [codeSlotValue, setCodeSlotValue] = useState('')
  const [codeSlotStatus, setCodeSlotStatus] = useState('idle') // 'idle' | 'success' | 'error'
  const [headerTripCode, setHeaderTripCode] = useState('')
  const [headerCodeStatus, setHeaderCodeStatus] = useState('idle')

  // Live ISO today string to prevent past date scheduling
  const todayISO = new Date().toISOString().split('T')[0]

  // State: Memories Auto-cycling slideshow
  const [currentMemoryIdx, setCurrentMemoryIdx] = useState(0)
  const [isMemoriesPaused, setIsMemoriesPaused] = useState(false)

  // State: Trip Library Tab Filter ('upcoming' | 'completed')
  const [libraryFilter, setLibraryFilter] = useState('upcoming')
  const [requestModalTab, setRequestModalTab] = useState(null)
  const [requestActionId, setRequestActionId] = useState(null)
  const [requestActionError, setRequestActionError] = useState('')

  // ─── USER'S CONFIRMED & UPCOMING TRIPS (SYNCED WITH REAL DATABASE) ───
  const [tripSyncTick, setTripSyncTick] = useState(0)
  useEffect(() => {
    const handleSync = () => setTripSyncTick((prev) => prev + 1)
    window.addEventListener('ghummakad-request-update', handleSync)
    window.addEventListener('ghummakad-user-switched', handleSync)
    window.addEventListener('storage', handleSync)
    return () => {
      window.removeEventListener('ghummakad-request-update', handleSync)
      window.removeEventListener('ghummakad-user-switched', handleSync)
      window.removeEventListener('storage', handleSync)
    }
  }, [])

  const joinedTrips = useMemo(() => getUserJoinedTrips(user), [user, tripSyncTick])
  const createdTrips = useMemo(() => getUserCreatedTrips(user), [user, tripSyncTick])
  const completedTrips = useMemo(() => getUserCompletedTrips(user), [user, tripSyncTick])
  const sentJoinRequests = useMemo(
    () => requestService.getCodeSentRequests().filter((request) => ['pending', 'accepted', 'declined', 'rejected'].includes(request.status)),
    [user, tripSyncTick]
  )
  const receivedJoinRequests = useMemo(
    () => requestService.getCodeReceivedRequests().filter((request) => ['pending', 'accepted', 'declined', 'rejected'].includes(request.status)),
    [user, tripSyncTick]
  )

  // Resolve chronological upcoming queue (active or soonest scheduled trip first)
  const upcomingQueue = useMemo(() => {
    const rawTrips = [...createdTrips, ...joinedTrips]
    if (rawTrips.length === 0) return []

    const seen = new Set()
    const seenTitleDate = new Set()
    const unique = []
    for (const item of rawTrips) {
      if (!item) continue
      const compactKey = String(item.code || item.id || item.title || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
      const titleKey = String(item.title || item.name || '').toLowerCase().trim()
      if (compactKey && seen.has(compactKey)) continue
      if (titleKey && seenTitleDate.has(titleKey)) continue
      if (compactKey) seen.add(compactKey)
      if (titleKey) seenTitleDate.add(titleKey)
      unique.push(item)
    }

    const now = new Date()
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    const activeOrFuture = unique.filter((t) => {
      if (t.isCompleted || t.status === 'completed') return false
      const parsed = parseTripDates(t)
      return !parsed || !parsed.isValid || parsed.end >= todayMidnight
    })

    return [...activeOrFuture].sort((a, b) => {
      const parsedA = parseTripDates(a)
      const parsedB = parseTripDates(b)
      const startA = parsedA?.isValid ? parsedA.start.getTime() : Number.MAX_SAFE_INTEGER
      const startB = parsedB?.isValid ? parsedB.start.getTime() : Number.MAX_SAFE_INTEGER
      return startA - startB
    })
  }, [joinedTrips, createdTrips])

  const upcomingTrip = useMemo(() => {
    if (upcomingQueue.length === 0) return null
    const t = upcomingQueue[0]
    const parsed = parseTripDates(t)
    const now = new Date()
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    let queueLabel = 'NEXT IN QUEUE'
    if (parsed?.isValid) {
      const diffDays = Math.round((parsed.start - todayMidnight) / (1000 * 60 * 60 * 24))
      if (diffDays <= 0 && parsed.end >= todayMidnight) {
        queueLabel = 'ACTIVE NOW'
      } else if (diffDays === 1) {
        queueLabel = 'STARTS TOMORROW'
      } else if (diffDays > 1) {
        queueLabel = `IN ${diffDays} DAYS`
      }
    }
    const depDate =
      t.departureDate ||
      (parsed?.isValid
        ? parsed.start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        : t.dates
          ? t.dates.split(/[–—-]/)[0].trim()
          : 'Upcoming')
    const realMemberCount =
      Math.max(
        Number(t.memberCount) || 0,
        Array.isArray(t.members) ? t.members.length : Number(t.members) || 0
      ) || 1
    return {
      id: t.id || t.code,
      code: t.code || t.id,
      title: t.title || t.name || 'Upcoming Expedition',
      fromTo: t.route || t.fromTo || `${t.startingLocation || 'Origin'} → ${t.destination || 'Destination'}`,
      location: t.destination || t.location || 'India',
      departureDate: depDate,
      duration: t.duration || 'Custom Trip',
      confirmedExplorers: realMemberCount,
      coverImage: t.coverImage || t.image || null,
      description: t.description || 'Your confirmed upcoming expedition.',
      queueLabel,
      queueCount: upcomingQueue.length,
    }
  }, [upcomingQueue])

  // User-scoped Bookshelf items (strictly linked to this user's hosted, joined & completed trips, sorted chronologically)
  const currentShelfTrips = useMemo(() => {
    const now = new Date()
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const completedCodeSet = new Set(
      completedTrips.map((t) => String(t?.code || t?.id || '').toUpperCase().trim()).filter(Boolean)
    )

    const rawList =
      libraryFilter === 'upcoming'
        ? [...createdTrips, ...joinedTrips].filter((t) => {
          if (!t) return false
          if (t.isCompleted || t.status === 'completed') return false
          const codeKey = String(t.code || t.id || '').toUpperCase().trim()
          if (codeKey && completedCodeSet.has(codeKey)) return false
          const parsed = parseTripDates(t)
          return !parsed || !parsed.isValid || parsed.end >= todayMidnight
        })
        : [...completedTrips]

    const seen = new Set()
    const seenTitleDate = new Set()
    const unique = []
    for (const item of rawList) {
      if (!item) continue
      const compactKey = String(item.code || item.id || item.title || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
      const titleKey = String(item.title || item.name || '').toLowerCase().trim()
      if (compactKey && seen.has(compactKey)) continue
      if (titleKey && seenTitleDate.has(titleKey)) continue
      if (compactKey) seen.add(compactKey)
      if (titleKey) seenTitleDate.add(titleKey)
      unique.push(item)
    }

    unique.sort((a, b) => {
      const pA = parseTripDates(a)
      const pB = parseTripDates(b)
      if (libraryFilter === 'upcoming') {
        const tA = pA?.isValid ? pA.start.getTime() : Number.MAX_SAFE_INTEGER
        const tB = pB?.isValid ? pB.start.getTime() : Number.MAX_SAFE_INTEGER
        return tA - tB
      }
      const tA = pA?.isValid ? pA.end.getTime() : 0
      const tB = pB?.isValid ? pB.end.getTime() : 0
      return tB - tA
    })

    const isGenericCreator = (val) => {
      if (!val || typeof val !== 'string') return true
      const v = val.trim().toLowerCase()
      return (
        v === 'expedition host' ||
        v === 'trip creator' ||
        v === 'you' ||
        v === 'you (trip creator)' ||
        v === 'you (host)'
      )
    }

    return unique.map((item, idx) => {
      const role = item.isCreator || item.userRole === 'Admin' ? 'Admin' : 'Joined'
      const creator =
        (!isGenericCreator(item.createdBy) && item.createdBy) ||
        (!isGenericCreator(item.hostName) && item.hostName) ||
        (!isGenericCreator(item.host) && item.host) ||
        (role === 'Admin' ? (user?.name || user?.email?.split('@')[0] || '') : '')

      return {
        ...item,
        id: item.code || item.id || `trip-${libraryFilter}-${idx}`,
        title: item.title,
        destination: item.destination || item.location || 'Expedition',
        dates: item.dates || 'Upcoming',
        createdBy: creator,
        userRole: role,
        author: creator,
        image_url: item.image || item.coverImage,
        screenshot_url: item.image || item.coverImage,
        image: item.image || item.coverImage,
        description: item.description || `${item.title} — ${item.destination || 'Expedition'} (${item.dates || 'Scheduled'}).`,
        tech: item.tech || [
          item.destination || item.location,
          item.dates,
          item.code ? `Trip Code: ${item.code}` : (item.rating ? `Rating: ${item.rating} ★` : 'Verified Log'),
        ].filter(Boolean),
      }
    })
  }, [libraryFilter, user, createdTrips, joinedTrips, completedTrips])

  const [memoriesDeck, setMemoriesDeck] = useState([])

  const shuffleMemoriesDeck = (items, avoidFirstId = null) => {
    const arr = [...(items || [])]
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
        ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    if (arr.length > 1 && avoidFirstId && arr[0]?.id === avoidFirstId) {
      ;[arr[0], arr[1]] = [arr[1], arr[0]]
    }
    return arr
  }

  const [memoriesSyncTick, setMemoriesSyncTick] = useState(0)
  useEffect(() => {
    const bump = () => setMemoriesSyncTick((prev) => prev + 1)
    window.addEventListener('ghummakad-photos-updated', bump)
    window.addEventListener('storage', bump)
    return () => {
      window.removeEventListener('ghummakad-photos-updated', bump)
      window.removeEventListener('storage', bump)
    }
  }, [])

  // Load all photos across all of this user's confirmed trips (completed, ongoing, upcoming)
  // Combines PostgreSQL/Cloudinary (/api/trip-photos/my-memories) + per-trip gallery photos
  useEffect(() => {
    let cancelled = false

    const loadAllUserMemories = async () => {
      const collected = []
      const seenUrls = new Set()
      const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('ghummakad_token') : null

      const pushUniquePhoto = (id, url, title) => {
        if (!url || seenUrls.has(url)) return
        seenUrls.add(url)
        collected.push({ id: id || url, image: url, title: title || 'Trip Memory' })
      }

      // 1. Live PostgreSQL/Cloudinary photos across ALL confirmed trips (completed, ongoing, upcoming)
      if (token) {
        try {
          const res = await fetch(`${backendUrl}/api/trip-photos/my-memories`, {
            headers: { Authorization: `Bearer ${token}` },
            credentials: 'include',
          })
          if (res.ok) {
            const data = await res.json().catch(() => ({}))
            const rows = Array.isArray(data?.photos) ? data.photos : []
            for (const p of rows) {
              pushUniquePhoto(p.id, p.imageUrl || p.url, p.caption || p.Trip?.name)
            }
          }
        } catch { }
      }

      // 2. Per-trip gallery photos (mock/seeded & local gallery) for this user's confirmed trips
      const allUserTrips = [...createdTrips, ...joinedTrips, ...completedTrips]
      const seenCodes = new Set()
      for (const t of allUserTrips) {
        const code = String(t?.code || t?.id || '').toUpperCase().trim()
        if (!code || seenCodes.has(code)) continue
        seenCodes.add(code)
        try {
          const saved = localStorage.getItem(`ghummakad_photos_${code}`)
          if (saved) {
            const parsed = JSON.parse(saved)
            if (Array.isArray(parsed)) {
              for (const p of parsed) {
                pushUniquePhoto(p.id, p.url || p.image, p.caption)
              }
            }
          }
        } catch { }
      }

      if (cancelled) return
      setMemoriesDeck(shuffleMemoriesDeck(collected))
      setCurrentMemoryIdx(0)
    }

    loadAllUserMemories()
    return () => {
      cancelled = true
    }
  }, [user?.id, createdTrips.length, joinedTrips.length, completedTrips.length, memoriesSyncTick])

  // Auto-cycle Memories slideshow one-by-one in random order with zero repetition until all are shown
  useEffect(() => {
    if (isMemoriesPaused || memoriesDeck.length <= 1) return
    const timer = setInterval(() => {
      setCurrentMemoryIdx((prev) => {
        const next = prev + 1
        if (next >= memoriesDeck.length) {
          const lastShown = memoriesDeck[prev]
          setMemoriesDeck((deck) => shuffleMemoriesDeck(deck, lastShown?.id))
          return 0
        }
        return next
      })
    }, 4500)
    return () => clearInterval(timer)
  }, [isMemoriesPaused, memoriesDeck.length])

  // Fetch / verify active backend session to get latest real user data
  useEffect(() => {
    const token = localStorage.getItem('ghummakad_token')
    const verifySession = async () => {
      try {
        const csrfRes = await fetch(`${API_BASE_URL}/csrf-token`, { credentials: 'include' })
        if (!csrfRes.ok) return
        const { csrfToken } = await csrfRes.json()
        const headers = { 'x-csrf-token': csrfToken }
        if (token) headers['Authorization'] = `Bearer ${token}`

        const res = await fetch(`${API_BASE_URL}/me`, {
          method: 'GET',
          headers,
          credentials: 'include',
        })
        if (res.ok) {
          const data = await res.json()
          if (data?.user) {
            setUser(data.user)
            localStorage.setItem('ghummakad_user', JSON.stringify(data.user))
            fetchUserTripsFromBackend(data.user)
          } else {
            fetchUserTripsFromBackend(user)
          }
        }
      } catch { }
    }
    verifySession()
  }, [])

  const resolveTripFromLocalOrBackend = async (rawCode) => {
    const clean = String(rawCode || '').trim().toUpperCase()
    if (!clean) return null
    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
      const token = localStorage.getItem('ghummakad_token')
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      const res = await fetch(`${backendUrl}/api/trip/by-code/${encodeURIComponent(clean)}`, {
        headers,
        credentials: 'include',
      })
      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        if (data?.trip) return data.trip
      }
    } catch { }
    return null
  }

  const processJoinCode = async (rawCode, setCodeStatus) => {
    const code = String(rawCode || '').trim().toUpperCase()
    const showResult = (title, message, status = 'error') => {
      setCodeStatus(status)
      setFailedTripCode(code)
      setJoinModalTitle(title)
      setJoinErrorMsg(message)
      setActiveModal('invalid-code')
    }
    if (!code) {
      showResult('Invalid Trip Code', 'Please enter an 8-character trip code.')
      return
    }

    const trip = await resolveTripFromLocalOrBackend(code)
    if (!trip) {
      showResult('Invalid Trip Code', `Trip with code #${code} does not exist. Please enter a valid code.`)
      return
    }

    const canonicalCode = trip.code || trip.joinCode || String(trip.id)
    const compactCode = (value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
    const matchingRequest = sentJoinRequests.find((request) =>
      (request.tripId && String(request.tripId) === String(trip.id)) ||
      compactCode(request.tripCode || request.code) === compactCode(canonicalCode)
    )
    const allCommittedTrips = [...joinedTrips, ...createdTrips]
    const alreadyCommitted = Boolean(trip.isCurrentUserMember) || allCommittedTrips.some((item) =>
      compactCode(item.code || item.id) === compactCode(canonicalCode)
    )
    const requestStatus = trip.requestStatus || matchingRequest?.status

    if (alreadyCommitted || requestStatus === 'accepted') {
      showResult('Trip Already Joined', `You are already a confirmed member of ${trip.title || trip.name}.`, 'success')
      return
    }
    if (requestStatus === 'pending') {
      showResult('Request Pending', `Your request to join ${trip.title || trip.name} is already waiting for host approval.`, 'success')
      return
    }

    if (trip.status === 'completed' || trip.isCompleted === true) {
      showResult('Expedition Concluded', `Expedition #${code} has already concluded and is completed.`)
      return
    }
    if (hasTripStarted(trip)) {
      showResult('Expedition Already Started', `Expedition #${code} has already started. Its crew is final and no new members can join.`)
      return
    }

    const spots = trip.spotsRemaining ?? trip.spotsLeft ?? (trip.maxPeople ? trip.maxPeople - (trip.members?.length || 0) : 2)
    if (spots <= 0) {
      showResult('Expedition Full', `Expedition #${code} (${trip.title || trip.name}) is already at full capacity.`)
      return
    }

    const overlap = checkDateOverlap(trip, allCommittedTrips)
    if (overlap.hasOverlap) {
      showResult('Schedule Conflict', overlap.message)
      return
    }

    try {
      const result = await submitCodeJoinRequest(trip, code, user)
      if (result.status === 'joined') {
        showResult('Trip Already Joined', `You are already a confirmed member of ${trip.title || trip.name}.`, 'success')
      } else {
        showResult('Request Sent', `Your request to join ${trip.title || trip.name} has been sent to the host for review.`, 'success')
      }
    } catch (error) {
      showResult('Unable to Request Entry', error.message || 'Unable to submit your join request.')
    }
  }

  const handleJoinTripSubmit = (e, codeOverride) => {
    e?.preventDefault()
    processJoinCode(codeOverride || codeSlotValue || joinCodeInput, setCodeSlotStatus)
  }

  const validateAndJoinTrip = (rawCode) => processJoinCode(rawCode || headerTripCode, setHeaderCodeStatus)

  const handleCancelDashboardRequest = async (request) => {
    const confirmed = await confirm({
      title: 'Cancel join request?',
      message: `Your request for ${request.tripTitle || 'this trip'} will be withdrawn.`,
      confirmLabel: 'Cancel request',
    })
    if (!confirmed) return
    await cancelJoinRequest(request.tripCode, request.id)
    requestService.syncFromCloud()
  }

  const handleDashboardRequestDecision = async (request, decision) => {
    setRequestActionId(String(request.id))
    setRequestActionError('')
    try {
      const succeeded = decision === 'accept'
        ? await requestService.acceptReceivedRequest(request.id)
        : await requestService.declineReceivedRequest(request.id)
      if (succeeded) requestService.syncFromCloud()
      else setRequestActionError('This request could not be updated. Please try again.')
    } catch (error) {
      setRequestActionError(error.message || 'This request could not be updated. Please try again.')
    } finally {
      setRequestActionId(null)
    }
  }

  const handleHeaderJoinTrip = (e) => {
    if (e) e.preventDefault()
    validateAndJoinTrip(headerTripCode)
  }

  // Real user details derived from live auth
  const displayName = user?.name || 'Explorer'
  const firstName = displayName.split(' ')[0]

  return (
    <div className="min-h-screen bg-[#FDF0D5] text-[#1A1816] font-sans selection:bg-[#C1121F] selection:text-[#FDF0D5] relative flex flex-col justify-between overflow-x-clip">

      {/* ─── 1. SYNCHRONIZED FLOATING DOCK NAVBAR (STICKY / MOVABLE ON SCROLL) ─── */}
      <NavbarDock />

      {requestModalTab && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A1816]/55 p-3 backdrop-blur-sm"
          onClick={() => setRequestModalTab(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashboard-requests-title"
            className="w-full max-w-xl max-h-[85vh] overflow-hidden rounded-2xl border border-[#C1121F]/20 bg-[#FFFDF8] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#1A1816]/10 px-4 py-4 sm:px-5">
              <div>
                <h2 id="dashboard-requests-title" className="font-brand text-xl font-black text-[#1A1816]">Trip Requests</h2>
                <p className="mt-1 text-xs text-[#1A1816]/60">Requests sent or received using a trip code</p>
              </div>
              <button
                type="button"
                onClick={() => setRequestModalTab(null)}
                className="rounded-lg p-2 text-[#1A1816]/60 hover:bg-black/5 hover:text-[#C1121F]"
                aria-label="Close requests"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="grid grid-cols-2 gap-1 border-b border-[#1A1816]/10 bg-[#F5E9D5]/60 p-2">
              <button
                type="button"
                onClick={() => { setRequestModalTab('sent'); setRequestActionError('') }}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${requestModalTab === 'sent' ? 'bg-white text-[#C1121F] shadow-sm' : 'text-[#1A1816]/65 hover:bg-white/60'}`}
              >
                Sent ({sentJoinRequests.length})
              </button>
              <button
                type="button"
                onClick={() => { setRequestModalTab('received'); setRequestActionError('') }}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${requestModalTab === 'received' ? 'bg-white text-[#C1121F] shadow-sm' : 'text-[#1A1816]/65 hover:bg-white/60'}`}
              >
                Incoming ({receivedJoinRequests.length})
              </button>
            </div>

            {requestActionError && (
              <p role="alert" className="mx-4 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 sm:mx-5">
                {requestActionError}
              </p>
            )}

            <div className="max-h-[calc(85vh-142px)] space-y-2 overflow-y-auto p-4 sm:p-5">
              {requestModalTab === 'sent' && (sentJoinRequests.length ? sentJoinRequests.map((request) => {
                const status = request.status === 'rejected' ? 'declined' : request.status
                const statusStyle = status === 'accepted'
                  ? 'bg-emerald-100 text-emerald-800'
                  : status === 'pending'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-rose-100 text-rose-800'
                return (
                  <article key={request.id} className="rounded-xl border border-[#1A1816]/10 bg-white p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-[#1A1816]">{request.tripTitle || 'Trip request'}</h3>
                        <p className="mt-1 text-xs text-[#1A1816]/60">Code: #{request.tripCode || request.tripId}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${statusStyle}`}>{status}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#1A1816]/8 pt-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/trip/${encodeURIComponent(request.tripCode || request.tripId)}`)}
                        className="text-xs font-bold text-[#C1121F] hover:underline"
                      >
                        View trip
                      </button>
                      {status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancelDashboardRequest(request)}
                          className="text-xs font-bold text-rose-700 hover:underline"
                        >
                          Cancel request
                        </button>
                      )}
                    </div>
                  </article>
                )
              }) : <p className="py-10 text-center text-sm text-[#1A1816]/55">You have not sent any trip-code requests.</p>)}

              {requestModalTab === 'received' && (receivedJoinRequests.length ? receivedJoinRequests.map((request) => {
                const status = request.status === 'rejected' ? 'declined' : request.status
                return (
                  <article key={request.id} className="rounded-xl border border-[#1A1816]/10 bg-white p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-[#1A1816]">{request.applicantName || 'Explorer'}</h3>
                        <p className="mt-1 truncate text-xs text-[#1A1816]/60">For {request.tripTitle || 'your trip'} · #{request.tripCode || request.tripId}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${status === 'accepted' ? 'bg-emerald-100 text-emerald-800' : status === 'pending' ? 'bg-amber-100 text-amber-900' : 'bg-rose-100 text-rose-800'}`}>{status}</span>
                    </div>
                    {request.message && <p className="mt-2 rounded-lg bg-[#F8F1E6] px-3 py-2 text-xs leading-relaxed text-[#1A1816]/75">{request.message}</p>}
                    {status === 'pending' && (
                      <div className="mt-3 flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={requestActionId === String(request.id)}
                          onClick={() => handleDashboardRequestDecision(request, 'decline')}
                          className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          disabled={requestActionId === String(request.id)}
                          onClick={() => handleDashboardRequestDecision(request, 'accept')}
                          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          {requestActionId === String(request.id) ? 'Updating…' : 'Accept'}
                        </button>
                      </div>
                    )}
                  </article>
                )
              }) : <p className="py-10 text-center text-sm text-[#1A1816]/55">No trip-code requests have come in.</p>)}
            </div>
          </section>
        </div>
      )}

      {/* ─── AMBIENT WARM SANDSTONE ILLUMINATION ─── */}
      <div className="fixed top-0 left-1/4 w-[600px] h-[350px] bg-gradient-to-br from-[#C1121F]/8 via-[#F5E5C9]/50 to-transparent rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="fixed bottom-0 right-10 w-[450px] h-[450px] bg-gradient-to-tl from-[#C1121F]/6 via-[#FDF0D5] to-transparent rounded-full blur-[130px] pointer-events-none z-0" />

      {/* Subtle Sandstone Grain Texture */}
      <div
        className="fixed inset-0 opacity-[0.03] pointer-events-none z-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(193, 18, 31, 0.4) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* ─── MAIN DASHBOARD CONTENT (MATCHING USER MOCKUP RESTRUCTURE) ─── */}
      <main className="relative z-10 max-w-[1380px] mx-auto w-full px-3 sm:px-6 pt-3 sm:pt-4 pb-12 flex flex-col gap-4">

        {/* ══════════════════════════════════════════════════════════════
            TOP HEADER BAR: WELCOME GREETING + 4 ACTION BUTTONS
           ══════════════════════════════════════════════════════════════ */}
        <section
          className="rounded-2xl sm:rounded-3xl py-2.5 sm:py-3 px-4 sm:px-6 relative overflow-hidden border shadow-sm transition-all"
          style={{
            background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
            borderColor: 'rgba(193, 18, 31, 0.20)',
            boxShadow: '0 12px 30px -10px rgba(120, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

            {/* Left: Welcome back, [User] */}
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C1121F]/10 border border-[#C1121F]/20 text-[#C1121F] text-[10px] font-bold uppercase tracking-wider mb-1.5">
                <span>✦ Explorer Dashboard</span>
              </div>
              <h1 className="font-brand font-black text-2xl sm:text-3xl text-[#1A1816] tracking-tight leading-tight">
                Welcome back, <span className="text-[#C1121F]">{firstName}</span>
              </h1>
              <p className="text-xs text-[#1A1816]/70 mt-1 font-medium">
                Your expedition headquarters • Plan trips, view schedules & manage journals.
              </p>
            </div>

            {/* Right: 4 Controls */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">

              {/* 1. Plan Trip */}
              <button
                type="button"
                onClick={() => setActiveModal('plan')}
                className="inline-flex items-center gap-1.5 px-4 py-2 sm:py-2.5 rounded-full bg-gradient-to-r from-[#C1121F] via-[#9E1B32] to-[#780000] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Plan Trip</span>
              </button>

              {/* 2. Explore Community & Public Trips */}
              <button
                type="button"
                onClick={() => navigate('/community')}
                className="inline-flex items-center gap-1.5 px-4 py-2 sm:py-2.5 rounded-full bg-[#FFFDF8]/95 hover:bg-[#FFF8EE] border border-[#C1121F]/20 text-[#1A1816] font-bold text-xs tracking-wide shadow-2xs hover:scale-105 active:scale-95 transition-all cursor-pointer"
                title="Browse & Join Public Expeditions"
              >
                <Compass className="w-3.5 h-3.5 text-[#C1121F]" />
                <span>Explore</span>
              </button>

              {/* 3 & 4. Direct CodeSlots Boxes + Join Action */}
              <div className="relative inline-flex flex-wrap items-center gap-2 p-1.5 sm:p-2 rounded-2xl bg-[#FFFDF8]/95 border border-[#C1121F]/25 shadow-2xs hover:border-[#C1121F]/40 transition-all">
                <form
                  onSubmit={handleHeaderJoinTrip}
                  className="flex flex-wrap items-center gap-2"
                >
                  <div className="hidden sm:flex items-center gap-1 text-[11px] font-bold text-[#1A1816]/70 uppercase tracking-wider pl-1">
                    <Key className="w-3.5 h-3.5 text-[#C1121F]" />
                    <span>Trip Code:</span>
                  </div>
                  <CodeSlots
                    length={8}
                    value={headerTripCode}
                    status={headerCodeStatus}
                    onChange={(code) => {
                      setHeaderTripCode(code)
                      if (headerCodeStatus !== 'idle') setHeaderCodeStatus('idle')
                      if (joinErrorMsg) setJoinErrorMsg('')
                    }}
                    onComplete={(code) => {
                      setHeaderTripCode(code)
                    }}
                    accentColor="#C1121F"
                    inkColor="#C1121F"
                    slotColor="#FAF0DD"
                    digitColor="#FDF0D5"
                    dangerColor="#C1121F"
                    slotSize={31}
                    gap={4}
                    radius={8}
                    bounce={0.2}
                    settle={0.3}
                    rise={6}
                    cascade={20}
                    ariaLabel="Trip code slots"
                  />
                  <button
                    type="submit"
                    disabled={headerCodeStatus === 'success'}
                    className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#E5A81E] text-[#1A1816] font-black text-xs uppercase tracking-wider shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer border border-[#D4A220]"
                  >
                    <span>Join</span>
                    <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                </form>
              </div>

            </div>

          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════
            2-COLUMN BENTO GRID:
            LEFT (8 COLS): [UPCOMING TRIP + MEMORIES] OVER [YOUR TRIPS]
            RIGHT (4 COLS): [ELONGATED CALENDAR] OVER [DAY PLANNER]
           ══════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">

          {/* ─── LEFT 8-COLUMN STACK ─── */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">

              {/* ─── BOX 1: UPCOMING TRIP (ELEVATED & HIGHLIGHTED) ─── */}
              {upcomingTrip ? (
                <div
                  onClick={() => {
                    const code = upcomingTrip.code
                    navigate(`/trip/${encodeURIComponent(code)}`)
                  }}
                  className="rounded-3xl p-2.5 sm:p-3 flex flex-col justify-between border shadow-sm transition-all relative overflow-hidden h-[390px] xl:h-[400px] group cursor-pointer"
                  style={{
                    background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
                    borderColor: 'rgba(193, 18, 31, 0.22)',
                    boxShadow: '0 12px 30px -10px rgba(120, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
                  }}
                >
                  {/* 1) Top Panoramic Image with Cursive Heading, Queue Badge, and White Title + Venue Overlay */}
                  <div className="flex-1 min-h-[240px] rounded-2xl overflow-hidden relative border border-[#C1121F]/15 shadow-2xs">
                    <img
                      src={upcomingTrip.coverImage}
                      alt={upcomingTrip.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/55 pointer-events-none" />

                    {/* Top: Larger Cursive Heading with Black Inner Stroke & Right Extrusion Shadow */}
                    <div className="absolute top-3.5 left-4 z-10">
                      <h2
                        className="text-white text-4xl sm:text-5xl font-bold tracking-wide select-none leading-none"
                        style={{
                          fontFamily: "'Caveat', cursive",
                          WebkitTextStroke: '1.3px #000000',
                          paintOrder: 'stroke fill',
                          textShadow: '1px 1px 0px #000, 2px 2px 0px #000, 3px 3px 0px #000, 4px 4px 0px #000, 5px 5px 0px #000, 0 8px 16px rgba(0,0,0,0.9)',
                        }}
                      >
                        Upcoming Trip
                      </h2>
                    </div>

                    {/* Bottom: White Trip Name + Venue (Left) & Active Status Pill (Right) */}
                    <div className="absolute bottom-3 left-4 right-3 z-10 flex items-end justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-brand font-black text-lg sm:text-xl text-white tracking-tight leading-snug truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                          {upcomingTrip.title}
                        </h3>
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 mt-0.5 max-w-full drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-white" />
                          <span className="truncate">{upcomingTrip.location || upcomingTrip.fromTo}</span>
                        </p>
                      </div>

                      <span className="px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/25 text-[#FDF0D5] text-[9.5px] font-black uppercase tracking-wider shadow-sm shrink-0">
                        {upcomingTrip.queueLabel}
                        {upcomingTrip.queueCount > 1 ? ` · 1/${upcomingTrip.queueCount}` : ''}
                      </span>
                    </div>
                  </div>

                  {/* 2) Clean Bottom Bar: Date, Duration, People + View Trip Action */}
                  <div className="shrink-0 bg-white/92 backdrop-blur-md rounded-2xl p-3 sm:p-3.5 border border-[#C1121F]/15 shadow-2xs mt-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 sm:gap-3.5">
                        <div>
                          <p className="text-xs font-black text-[#1A1816] leading-none">
                            {upcomingTrip.departureDate}
                          </p>
                          <p className="text-[9px] text-[#1A1816]/55 font-mono font-bold uppercase tracking-wider mt-1">Date</p>
                        </div>
                        <div className="w-[1px] h-5 bg-[#C1121F]/15" />
                        <div>
                          <p className="text-xs font-black text-[#C1121F] leading-none">
                            {upcomingTrip.duration.split(',')[0].trim()}
                          </p>
                          <p className="text-[9px] text-[#1A1816]/55 font-mono font-bold uppercase tracking-wider mt-1">Duration</p>
                        </div>
                        <div className="w-[1px] h-5 bg-[#C1121F]/15" />
                        <div>
                          <p className="text-xs font-black text-[#1A1816] leading-none">
                            {upcomingTrip.confirmedExplorers} {upcomingTrip.confirmedExplorers === 1 ? 'Person' : 'People'}
                          </p>
                          <p className="text-[9px] text-[#1A1816]/55 font-mono font-bold uppercase tracking-wider mt-1">Crew</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          const code = upcomingTrip.code
                          navigate(`/trip/${encodeURIComponent(code)}`)
                        }}
                        className="px-3 sm:px-4 py-1.5 rounded-full bg-gradient-to-r from-[#C1121F] via-[#9E1B32] to-[#780000] hover:from-[#A00F1A] hover:to-[#600000] text-[#FDF0D5] font-black text-[11px] uppercase tracking-wider shadow-md shadow-[#C1121F]/20 hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                      >
                        <span>View Trip</span>
                        <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className="rounded-3xl p-5 flex flex-col items-center justify-center text-center border shadow-sm h-[390px] xl:h-[400px] space-y-3"
                  style={{
                    background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
                    borderColor: 'rgba(193, 18, 31, 0.22)',
                  }}
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center">
                    <Compass className="w-6 h-6" />
                  </div>
                  <h3 className="font-brand font-black text-lg text-[#1A1816]">No Upcoming Trips Yet</h3>
                  <p className="text-xs text-[#1A1816]/65 max-w-xs">
                    Plan your own expedition or explore public community trips to join a crew.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveModal('plan')}
                      className="px-4 py-2 rounded-full bg-[#C1121F] text-[#FDF0D5] font-bold text-xs cursor-pointer"
                    >
                      + Plan Trip
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/community')}
                      className="px-4 py-2 rounded-full bg-white border border-[#C1121F]/25 text-[#1A1816] font-bold text-xs cursor-pointer"
                    >
                      Explore
                    </button>
                  </div>
                </div>
              )}

              {/* ─── BOX 2: PURE FULL-BLEED MEMORIES CARD (SILKY CROSS-DISSOLVE) ─── */}
              <div
                className="rounded-3xl p-4 sm:p-5 relative overflow-hidden border shadow-lg h-[390px] xl:h-[400px] select-none"
                onMouseEnter={() => setIsMemoriesPaused(true)}
                onMouseLeave={() => setIsMemoriesPaused(false)}
                style={{
                  borderColor: 'rgba(193, 18, 31, 0.22)',
                  boxShadow: '0 12px 32px -8px rgba(0, 0, 0, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                }}
              >
                {/* Stacked Full-bleed Images with Smooth Cross-fade Dissolve & Ken-Burns Zoom */}
                {memoriesDeck.length > 0 ? memoriesDeck.map((mem, idx) => {
                  const isActive = idx === currentMemoryIdx
                  return (
                    <img
                      key={`${mem.id || 'mem'}-${idx}`}
                      src={mem.image}
                      alt={mem.title || 'Memory'}
                      loading="lazy"
                      className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out transform ${isActive
                        ? 'opacity-100 scale-100 z-[1]'
                        : 'opacity-0 scale-105 pointer-events-none z-[0]'
                        }`}
                    />
                  )
                }) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#1A1816]/90 px-6 text-center">
                    <p className="max-w-xs text-sm font-medium text-white/80">No trip memories yet. Photos from your trips will appear here.</p>
                  </div>
                )}

                {/* Subtle top vignette for heading readability */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/20 pointer-events-none z-[2]" />

                {/* Heading in white cursive with Black Inner Stroke & Deep Right Shadow */}
                <h2
                  className="relative z-10 text-white text-4xl sm:text-5xl lg:text-6xl font-bold tracking-wide select-none"
                  style={{
                    fontFamily: "'Caveat', cursive",
                    WebkitTextStroke: '1.3px #000000',
                    paintOrder: 'stroke fill',
                    textShadow: '1px 1px 0px #000, 2px 2px 0px #000, 3px 3px 0px #000, 4px 4px 0px #000, 5px 5px 0px #000, 6px 6px 0px #000, 0 8px 16px rgba(0,0,0,0.9)',
                  }}
                >
                  Memories
                </h2>
              </div>
            </div>

            {/* ─── BOX 4: YOUR TRIPS SHELF (LUXURY EXPLORER ATELIER) ─── */}
            <div
              className="flex-1 rounded-3xl p-5 sm:p-7 flex flex-col justify-between border shadow-xl relative overflow-hidden select-none"
              style={{
                background: 'linear-gradient(150deg, #FFFFFF 0%, #FAF2E3 45%, #F4E4C6 100%)',
                borderColor: 'rgba(193, 18, 31, 0.22)',
                boxShadow: '0 16px 38px -10px rgba(120, 0, 0, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
              }}
            >
              {/* Background Twist: Architectural Explorer Study Grid + Radial Ambient Warmth */}
              <div
                className="absolute inset-0 pointer-events-none opacity-35 z-0"
                style={{
                  backgroundImage: 'radial-gradient(rgba(193, 18, 31, 0.14) 1px, transparent 1px)',
                  backgroundSize: '24px 24px',
                }}
              />
              <div className="absolute inset-x-0 bottom-0 h-64 bg-[radial-gradient(ellipse_at_bottom,rgba(251,191,36,0.18),rgba(193,18,31,0.06),transparent_70%)] pointer-events-none z-0" />
              <div className="absolute top-0 right-0 w-80 h-80 bg-[radial-gradient(circle,rgba(251,191,36,0.12),transparent_70%)] pointer-events-none z-0" />

              {/* Top Bar: Large "Your Trips" Heading with Black Inner Border + Double-Border Aesthetic Buttons */}
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2 pb-1">
                {/* Left: Prominent "Your Trips" Heading in White and Black like Memories */}
                <div className="relative inline-block select-none py-1">
                  <h2
                    className="relative z-10 text-white text-5xl sm:text-6xl lg:text-7xl font-bold tracking-wide select-none"
                    style={{
                      fontFamily: "'Caveat', cursive",
                      WebkitTextStroke: '1.4px #000000',
                      paintOrder: 'stroke fill',
                      textShadow: '1px 1px 0px #000, 2px 2px 0px #000, 3px 3px 0px #000, 4px 4px 0px #000, 5px 5px 0px #000, 6px 6px 0px #000, 7px 7px 0px #000, 0 10px 20px rgba(0,0,0,0.95)',
                    }}
                  >
                    Your Trips
                  </h2>
                </div>

                {/* Right: Exactly Two Double-Border Designed Aesthetic Buttons */}
                <div className="flex items-center gap-2.5 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setLibraryFilter('upcoming')}
                    className={`px-4 sm:px-5 py-2 rounded-full font-brand font-bold text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 cursor-pointer ${libraryFilter === 'upcoming'
                      ? 'bg-gradient-to-r from-[#C1121F] to-[#780000] text-[#FDF0D5] border-2 border-[#FDF0D5] shadow-[0_0_0_2px_#C1121F,0_4px_16px_rgba(193,18,31,0.35)] scale-105'
                      : 'bg-white/80 hover:bg-white text-[#1A1816]/70 hover:text-[#1A1816] border-2 border-[#1A1816]/15 shadow-[0_0_0_1.5px_rgba(26,24,22,0.12)] hover:border-[#C1121F]/40'
                      }`}
                  >
                    Upcoming
                  </button>
                  <button
                    type="button"
                    onClick={() => setLibraryFilter('completed')}
                    className={`px-4 sm:px-5 py-2 rounded-full font-brand font-bold text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 cursor-pointer ${libraryFilter === 'completed'
                      ? 'bg-gradient-to-r from-[#C1121F] to-[#780000] text-[#FDF0D5] border-2 border-[#FDF0D5] shadow-[0_0_0_2px_#C1121F,0_4px_16px_rgba(193,18,31,0.35)] scale-105'
                      : 'bg-white/80 hover:bg-white text-[#1A1816]/70 hover:text-[#1A1816] border-2 border-[#1A1816]/15 shadow-[0_0_0_1.5px_rgba(26,24,22,0.12)] hover:border-[#C1121F]/40'
                      }`}
                  >
                    Completed
                  </button>
                </div>
              </div>

              {/* Direct Clean 3D Bookshelf over the Atelier Backdrop */}
              <div className="relative z-10 w-full my-auto py-1">
                <Bookshelf projects={currentShelfTrips} filterKey={libraryFilter} />
              </div>
            </div>
          </div>

          {/* ─── RIGHT 4-COLUMN STACK: ELONGATED CALENDAR + SHIFTED-DOWN DAY PLANNER ─── */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <CalendarTripWidget
              userTrips={[...joinedTrips, ...createdTrips, ...completedTrips]}
              className="min-h-[500px] lg:min-h-[520px]"
              sentRequestCount={sentJoinRequests.length}
              receivedRequestCount={receivedJoinRequests.filter((request) => request.status === 'pending').length}
              onOpenRequests={setRequestModalTab}
              onViewTrip={(trip) => {
                const code = trip?.code || trip?.id
                if (code) navigate(`/trip/${encodeURIComponent(code)}`)
              }}
            />

            {/* ─── BOX 5: DAY PLANNER / UPCOMING SCHEDULE ─── */}
            <div
              className="flex-1 rounded-3xl p-4 sm:p-5 flex flex-col justify-between border shadow-sm transition-all"
              style={{
                background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
                borderColor: 'rgba(193, 18, 31, 0.20)',
                boxShadow: '0 12px 30px -10px rgba(120, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
              }}
            >
              <div>
                {/* Memories-Style Header */}
                <div className="flex items-end justify-between pb-3 border-b border-[#1A1816]/10 mb-3 gap-2">
                  <div>
                    <h2
                      className="text-white text-4xl sm:text-5xl font-bold tracking-wide select-none leading-none"
                      style={{
                        fontFamily: "'Caveat', cursive",
                        WebkitTextStroke: '1.3px #000000',
                        paintOrder: 'stroke fill',
                        textShadow: '1px 1px 0px #000, 2px 2px 0px #000, 3px 3px 0px #000, 4px 4px 0px #000, 5px 5px 0px #000, 0 8px 16px rgba(0,0,0,0.45)',
                      }}
                    >
                      Day Planner
                    </h2>
                    <span className="text-[11px] text-[#1A1816]/65 mt-1.5 block font-medium">
                      Hour-by-hour expedition milestones
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C1121F]/10 border border-[#C1121F]/20 text-[#C1121F] text-[9.5px] font-bold shrink-0">
                    ● {upcomingTrip ? 'TRIP PLANNED' : 'NO ACTIVE TRIP'}
                  </span>
                </div>

                {/* Day Timeline */}
                {(() => {
                  let upcomingStages = []
                  if (upcomingTrip?.code) {
                    try {
                      const saved = localStorage.getItem(`ghummakad_itinerary_${upcomingTrip.code}`)
                      if (saved) upcomingStages = JSON.parse(saved)
                    } catch {}
                  }
                  if (Array.isArray(upcomingStages) && upcomingStages.length > 0) {
                    return (
                      <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                        {upcomingStages.map((st, idx) => (
                          <div
                            key={idx}
                            onClick={() => navigate(`/trip/${encodeURIComponent(upcomingTrip.code)}?tab=itinerary`)}
                            className="p-2.5 rounded-xl bg-white/85 border border-[#C1121F]/15 hover:border-[#C1121F]/40 transition-all cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px]">
                              <span className="px-2 py-0.5 rounded-full bg-[#C1121F] text-[#FDF0D5] font-black uppercase font-mono">
                                {st.day}
                              </span>
                              <span className="text-[#1A1816]/60 font-mono truncate">{st.time}</span>
                            </div>
                            <p className="text-xs font-bold text-[#1A1816] mt-1 truncate">{st.title}</p>
                            {st.desc && (
                              <p className="text-[11px] text-[#1A1816]/65 line-clamp-2 mt-0.5">{st.desc}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )
                  }
                  return (
                    <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                      <div className="min-h-32 flex items-center justify-center rounded-xl border border-dashed border-[#C1121F]/20 bg-white/50 px-5 text-center">
                        <p className="text-xs text-[#1A1816]/65">
                          {upcomingTrip ? 'No itinerary details are available for this trip yet.' : 'Your trip itinerary will appear here when you have an upcoming trip.'}
                        </p>
                      </div>
                    </div>
                  )
                })()}
              </div>

              {/* Bottom compact summary indicator */}
              <div className="mt-3 pt-2.5 border-t border-[#1A1816]/10 flex items-center justify-between text-[10px] text-[#1A1816]/70">
                <span className="font-medium">Itinerary</span>
                {upcomingTrip ? (
                  <button
                    type="button"
                    onClick={() => navigate(`/trip/${encodeURIComponent(upcomingTrip.code)}?tab=itinerary`)}
                    className="text-[#C1121F] font-bold font-mono bg-[#C1121F]/8 hover:bg-[#C1121F]/15 px-2 py-0.5 rounded-md border border-[#C1121F]/15 cursor-pointer"
                  >
                    Open Itinerary →
                  </button>
                ) : (
                  <span className="text-[#C1121F] font-bold font-mono bg-[#C1121F]/8 px-2 py-0.5 rounded-md border border-[#C1121F]/15">
                    Not available
                  </span>
                )}
              </div>
            </div>
          </div>

        </div>

      </main>

      {/* ─── FULL SITE FOOTER ─── */}
      {confirmationDialog}
      <Footer />

      {/* ══════════════════════════════════════════════════════════════
          MODALS: PLAN TRIP | JOIN TRIP WITH CODE | VIEW TRIP
         ══════════════════════════════════════════════════════════════ */}

      {/* 1. PLAN TRIP MODAL (WITH AI OR MANUAL) */}
      <PlanTripModal
        isOpen={activeModal === 'plan'}
        onClose={() => setActiveModal(null)}
        user={user}
        joinedTrips={joinedTrips}
        createdTrips={createdTrips}
        onTripCreated={(code, targetTab = 'overview') => {
          setActiveModal(null)
          navigate(`/trip/${encodeURIComponent(code)}${targetTab ? `?tab=${targetTab}` : ''}`)
        }}
      />

      {/* 2. JOIN TRIP WITH CODESLOTS MODAL */}
      {activeModal === 'join' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-gradient-to-br from-[#FFFDF8] via-[#FAF3E4] to-[#F5E6CC] border border-[#C1121F]/25 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl relative text-[#1A1816]">
            <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/10 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">🔑</span>
                <h3 className="font-brand font-black text-lg text-[#1A1816]">Join Expedition</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveModal(null)
                  setCodeSlotValue('')
                  setCodeSlotStatus('idle')
                }}
                className="w-7 h-7 rounded-full bg-[#C1121F]/10 hover:bg-[#C1121F]/20 text-[#C1121F] font-bold text-xs flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleJoinTripSubmit} className="space-y-4 text-xs">
              <div className="flex flex-col items-center justify-center py-2">
                <label className="block font-bold text-[#1A1816] uppercase text-[10.5px] mb-3 tracking-wider text-center">
                  Enter 8-Character Trip Code
                </label>

                {/* ─── REACT BITS CODESLOTS COMPONENT ─── */}
                <div className="flex justify-center w-full">
                  <CodeSlots
                    length={8}
                    value={codeSlotValue}
                    status={codeSlotStatus}
                    onChange={(code) => {
                      setCodeSlotValue(code)
                      if (codeSlotStatus !== 'idle') setCodeSlotStatus('idle')
                    }}
                    onComplete={(code) => {
                      setCodeSlotValue(code)
                    }}
                    accentColor="#C1121F"
                    inkColor="#C1121F"
                    slotColor="#FAF0DD"
                    digitColor="#FDF0D5"
                    dangerColor="#780000"
                    slotSize={46}
                    gap={8}
                    radius={14}
                    bounce={0.2}
                    settle={0.3}
                    rise={8}
                    cascade={20}
                    autoFocus={true}
                    ariaLabel="6-character trip invite code"
                  />
                </div>

                <p className="text-[10.5px] text-[#1A1816]/65 mt-3 text-center">
                  Enter the trip code shared by the lead explorer to join.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#1A1816]/10">
                <button
                  type="button"
                  onClick={() => {
                    setActiveModal(null)
                    setCodeSlotValue('')
                    setCodeSlotStatus('idle')
                  }}
                  className="px-4 py-2 rounded-full bg-[#FAF0DC] hover:bg-[#F5E7CE] border border-[#C1121F]/20 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-full bg-[#F5B82E] hover:bg-[#E5A81E] text-[#1A1816] font-black text-xs uppercase tracking-wider shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  Join Trip Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. EXPLORE PUBLIC TRIPS MODAL */}
      {activeModal === 'explore' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-gradient-to-br from-[#FFFDF8] via-[#FAF3E4] to-[#F5E6CC] border border-[#C1121F]/25 rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl relative text-[#1A1816]">
            <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/10 mb-4">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#C1121F]" />
                <h3 className="font-brand font-black text-lg text-[#1A1816]">Explore Public Expeditions</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-7 h-7 rounded-full bg-[#C1121F]/10 hover:bg-[#C1121F]/20 text-[#C1121F] font-bold text-xs flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1 text-xs">
              {[
                { title: 'Ladakh High Passes Bike Ride', dates: '12 Jul – 20 Jul 2027', code: 'LADK-4X99', slots: '2 spots left' },
                { title: 'Valley of Flowers Botanical Trek', dates: '02 Aug – 08 Aug 2027', code: 'FLWR-8K12', slots: '4 spots left' },
                { title: 'Varanasi Ghats & Cultural Walk', dates: '15 Oct – 19 Oct 2027', code: 'KSHI-1M45', slots: '3 spots left' },
              ].map((pub, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/20 flex items-center justify-between shadow-2xs">
                  <div>
                    <h4 className="font-bold text-[#1A1816]">{pub.title}</h4>
                    <p className="text-[10px] text-[#1A1816]/65">{pub.dates} • {pub.slots}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setJoinCodeInput(pub.code)
                      setActiveModal('join')
                    }}
                    className="px-3 py-1 rounded-full bg-[#F5B82E] text-[#1A1816] text-[10px] font-black uppercase tracking-wider"
                  >
                    Join ({pub.code})
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-full bg-[#FAF0DC] hover:bg-[#F5E7CE] border border-[#C1121F]/20 font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. SIMPLE INVALID / FULL / COMPLETED TRIP CODE POPUP MODAL */}
      {activeModal === 'invalid-code' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div
            className="rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl relative text-[#1A1816] border-2 border-[#C1121F]/25 text-center animate-in zoom-in-95 duration-150"
            style={{
              background: 'linear-gradient(150deg, #FFFFFF 0%, #FAF3E4 50%, #F5E6CC 100%)',
              boxShadow: '0 20px 50px -10px rgba(120, 0, 0, 0.25)',
            }}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#C1121F]/10 border border-[#C1121F]/25 text-[#C1121F] flex items-center justify-center mx-auto mb-3.5 shadow-2xs">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h3 className="font-brand font-black text-xl text-[#1A1816] tracking-tight">
              {joinModalTitle || 'Invalid Trip Code'}
            </h3>

            <p className="text-xs text-[#1A1816]/80 mt-2 leading-relaxed">
              {joinErrorMsg || `Trip with code #${failedTripCode || 'UNKNOWN'} does not exist. Please enter a valid code.`}
            </p>

            <div className="flex flex-col gap-2 mt-5">
              <button
                type="button"
                onClick={() => {
                  if (joinModalTitle === 'Trip Already Joined') {
                    setActiveModal(null)
                    navigate(`/trip/${encodeURIComponent(failedTripCode)}`)
                    return
                  }
                  setActiveModal(null)
                  setJoinErrorMsg('')
                  setHeaderTripCode('')
                  setCodeSlotValue('')
                  setHeaderCodeStatus('idle')
                  setCodeSlotStatus('idle')
                  const input = document.querySelector('input[aria-label="Trip code slots"]') || document.querySelector('form input')
                  if (input) input.focus()
                }}
                className="w-full py-2.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                {joinModalTitle === 'Trip Already Joined' ? 'Open Trip Dashboard' : 'OK, Got It'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
