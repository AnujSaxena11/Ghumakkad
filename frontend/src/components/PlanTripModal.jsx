import React, { useState, useEffect } from 'react'
import {
  Sparkles,
  PenLine,
  X,
  AlertCircle,
  Compass,
  MapPin,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Send,
  CheckCircle2,
  ArrowRight,
  Plane,
  Users,
  Calendar,
} from 'lucide-react'
import confetti from 'canvas-confetti'
import { api } from '../services/aiApi'
import { checkDateOverlap } from '../services/communityService'
import { getCsrfToken } from '../utils/csrfToken'
import {
  DEFAULT_USD_TO_INR,
  convertAmount,
  formatMoney,
  getInrConversionLabel,
  resolveTripCurrency,
} from '../utils/currency'

const INTEREST_OPTIONS = [
  'Sightseeing',
  'Local Food & Dining',
  'Cultural Heritage',
  'Scenic Nature',
  'Beaches & Watersports',
  'Hiking & Adventure',
  'Shopping & Bazaars',
  'Spa & Wellness',
]

const STYLE_OPTIONS = [
  'Balanced Explorer',
  'Budget Backpacking',
  'Mid-Range Comfort',
  'Luxury & Leisure',
  'Adventure & Trekking',
  'Cultural & Heritage',
]

export default function PlanTripModal({
  isOpen,
  onClose,
  user,
  joinedTrips = [],
  createdTrips = [],
  onTripCreated,
}) {
  const todayISO = new Date().toISOString().split('T')[0]
  const defaultFutureDate = (() => {
    const d = new Date()
    d.setDate(d.getDate() + 7)
    return d.toISOString().split('T')[0]
  })()

  // Primary Mode: 'ai' | 'manual'
  const [createMode, setCreateMode] = useState('ai')

  // Shared Schedule & Crew fields
  const [startDate, setStartDate] = useState(defaultFutureDate)
  const [durationDays, setDurationDays] = useState(5)
  const [maxTravelers, setMaxTravelers] = useState(4)
  const [formError, setFormError] = useState('')

  // Manual mode field
  const [manualDestination, setManualDestination] = useState('')
  const [manualSubmitting, setManualSubmitting] = useState(false)

  // AI mode fields
  const [aiSubMode, setAiSubMode] = useState('direct') // 'direct' | 'scout'
  const [origin, setOrigin] = useState('New Delhi, India')
  const [aiDestination, setAiDestination] = useState('')
  const [budget, setBudget] = useState(25000)
  const [currency, setCurrency] = useState('INR')
  const [usdToInr, setUsdToInr] = useState(DEFAULT_USD_TO_INR)
  const [tripScope, setTripScope] = useState('domestic')
  const [travelStyle, setTravelStyle] = useState('Balanced Explorer')
  const [selectedInterests, setSelectedInterests] = useState([
    'Sightseeing',
    'Local Food & Dining',
    'Cultural Heritage',
    'Scenic Nature',
  ])

  // Feasibility Check state
  const [feasibilityLoading, setFeasibilityLoading] = useState(false)
  const [feasibilityResult, setFeasibilityResult] = useState(null)

  // AI Scout state
  const [customPrompt, setCustomPrompt] = useState('')
  const [scoutLoading, setScoutLoading] = useState(false)
  const [scoutDestinations, setScoutDestinations] = useState([])
  const [scoutMessage, setScoutMessage] = useState('')
  const [scoutQuestions, setScoutQuestions] = useState([])
  const [clarificationAnswers, setClarificationAnswers] = useState({})

  // Building Full AI Trip state
  const [buildingAiTrip, setBuildingAiTrip] = useState(false)
  const [buildingDestinationName, setBuildingDestinationName] = useState('')

  useEffect(() => {
    if (!isOpen) return
    api.getExchangeRate()
      .then((res) => {
        if (res?.data?.usdToInr) setUsdToInr(Number(res.data.usdToInr))
      })
      .catch(() => {})
  }, [isOpen])

  useEffect(() => {
    const nextCur = resolveTripCurrency({
      planningMode: aiSubMode === 'direct' ? 'direct' : 'scout',
      tripScope,
      destination: aiSubMode === 'direct' ? aiDestination : '',
      origin,
    })
    if (nextCur !== currency) {
      setCurrency(nextCur)
      setBudget((prev) => convertAmount(prev, currency, nextCur, usdToInr))
    }
  }, [aiSubMode, tripScope, aiDestination, origin, currency, usdToInr])

  if (!isOpen) return null

  const validateDatesAndOverlap = (destTitle) => {
    const todayMidnight = new Date()
    todayMidnight.setHours(0, 0, 0, 0)
    const [y, m, d] = String(startDate || '').split('-').map(Number)
    const chosenStart = y && m && d ? new Date(y, m - 1, d) : new Date(startDate)
    if (isNaN(chosenStart) || chosenStart < todayMidnight) {
      setFormError('Cannot schedule in the past. Please select today or a future start date.')
      return null
    }

    const days = Math.max(1, Math.min(30, parseInt(durationDays, 10) || 5))
    const chosenEnd = new Date(chosenStart.getFullYear(), chosenStart.getMonth(), chosenStart.getDate() + days - 1)
    const pad2 = (n) => String(n).padStart(2, '0')
    const startDateISO = `${chosenStart.getFullYear()}-${pad2(chosenStart.getMonth() + 1)}-${pad2(chosenStart.getDate())}`
    const endDateISO = `${chosenEnd.getFullYear()}-${pad2(chosenEnd.getMonth() + 1)}-${pad2(chosenEnd.getDate())}`
    const formattedStart = chosenStart.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    const formattedEnd = chosenEnd.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

    const overlap = checkDateOverlap(
      {
        title: `${destTitle} Expedition`,
        startDate: startDateISO,
        endDate: endDateISO,
        dates: `${formattedStart} – ${formattedEnd}`,
      },
      [...joinedTrips, ...createdTrips]
    )
    if (overlap.hasOverlap) {
      setFormError(overlap.message)
      return null
    }

    return { days, startDateISO, endDateISO, formattedStart, formattedEnd }
  }

  const createBackendAndLocalTrip = async ({
    destTitle,
    dateMeta,
    aiPayload = null,
  }) => {
    const { days, startDateISO, endDateISO, formattedStart, formattedEnd } = dateMeta
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
    const token = localStorage.getItem('ghummakad_token')
    const csrfToken = token ? '' : await getCsrfToken(`${backendUrl}/api/auth/csrf-token`)
    let createdBackendTrip = null

    const tripName = `${destTitle} Expedition`.slice(0, 80)
    const desc = aiPayload?.itinerary?.overview || `Expedition to ${destTitle}`

    const res = await fetch(`${backendUrl}/api/trip/create-trip`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
      },
      credentials: 'include',
      body: JSON.stringify({
        name: tripName,
        desc,
        startingLocation: aiPayload?.origin || origin,
        destination: destTitle,
        startDate: startDateISO,
        endDate: endDateISO,
        isPublic: false,
        maxPeople: Number(maxTravelers) || 4,
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok && res.status !== 401) {
      throw new Error(data.message || data.error || 'Could not schedule trip on server.')
    }
    if (res.ok && data?.trip) {
      createdBackendTrip = data.trip
    }

    const randomCode =
      createdBackendTrip?.joinCode ||
      Math.random().toString(36).slice(2, 10).toUpperCase().padEnd(8, 'A')
    const tripId = createdBackendTrip?.id || `trip-custom-${randomCode.toLowerCase()}`

    // Convert AI itinerary days into stage summaries if AI payload exists
    const aiDays = aiPayload?.itinerary?.options?.[0]?.days || []
    const formattedStages =
      aiDays.length > 0
        ? aiDays.map((d) => ({
            day: `Day ${d.dayNumber}`,
            title: d.title || `Day ${d.dayNumber} Exploration`,
            desc: (d.slots || [])
              .map((s) => `${s.timeRange || s.period}: ${s.activity}${s.location ? ` (${s.location})` : ''}`)
              .join(' • '),
            time: d.slots?.[0]?.timeRange || '08:00 AM – 09:00 PM',
            milestone: d.clusterZone || d.theme || destTitle,
          }))
        : [
            {
              day: 'Day 1',
              title: `Expedition Briefing & Gear Muster (#${randomCode})`,
              desc: `Welcome crew to ${destTitle}. Check personal gear, transit schedules, and group logistics.`,
              time: '08:30 AM – 04:00 PM',
              milestone: 'Basecamp Muster Completed',
            },
          ]

    const newCustomTrip = {
      id: tripId,
      code: randomCode,
      title: tripName,
      city: destTitle.split(',')[0].trim(),
      status: 'upcoming',
      destination: destTitle,
      startingLocation: aiPayload?.origin || origin,
      route: `${aiPayload?.origin || origin || 'Basecamp'} → ${destTitle}`,
      startDate: startDateISO,
      endDate: endDateISO,
      durationDays: days,
      dates: days === 1 ? formattedStart : `${formattedStart} – ${formattedEnd}`,
      duration: days > 1 ? `${days} Days • ${days - 1} Nights` : '1 Day',
      budget: aiPayload ? formatMoney(aiPayload.budget, aiPayload.currency) : '₹14,500 / Explorer',
      coverImage: null,
      organizer: user?.name || user?.email?.split('@')[0] || 'Trip Creator',
      createdBy: user?.name || user?.email?.split('@')[0] || 'Trip Creator',
      hostName: user?.name || user?.email?.split('@')[0] || 'Trip Creator',
      isCreator: true,
      isPublic: false,
      members: [
        {
          name: user?.name || user?.email?.split('@')[0] || 'Trip Creator',
          role: 'Trip Creator & Lead Explorer',
          avatar: (user?.name || 'T').charAt(0).toUpperCase(),
        },
      ],
      itinerary: formattedStages,
      highlights: [
        `Created by You — Trip Code: ${randomCode}`,
        aiPayload ? 'AI Multi-Agent Planned Expedition' : 'Custom expedition convoy with host verification',
      ],
    }

    try {
      const existing = JSON.parse(localStorage.getItem('ghummakad_custom_trips') || '{}')
      existing[randomCode] = newCustomTrip
      localStorage.setItem('ghummakad_custom_trips', JSON.stringify(existing))
      localStorage.setItem(`ghummakad_itinerary_${randomCode}`, JSON.stringify(formattedStages))

      if (aiPayload) {
        localStorage.setItem(`ghummakad_ai_trip_${randomCode}`, JSON.stringify(aiPayload))
        if (aiPayload.budgetPlan?.costBreakdown) {
          const categories = Object.entries(aiPayload.budgetPlan.costBreakdown).map(([key, item]) => ({
            id: `cat-ai-${key}`,
            name: item.name || key,
            allocated: Number(item.optimized || item.baseline || 0),
          }))
          localStorage.setItem(
            `ghummakad_budget_${randomCode}`,
            JSON.stringify({
              mode: 'ai',
              totalTarget: Number(aiPayload.budgetPlan.optimizedTotal || aiPayload.budget || budget),
              categories,
            })
          )
        }
      }

      window.dispatchEvent(new Event('ghummakad-request-update'))
    } catch (err) {
      console.warn('Failed saving trip metadata locally:', err)
    }

    return randomCode
  }

  const handleManualSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    const destTitle = (manualDestination || 'Himalayan Ridge').trim()
    const dateMeta = validateDatesAndOverlap(destTitle)
    if (!dateMeta) return

    setManualSubmitting(true)
    try {
      const code = await createBackendAndLocalTrip({ destTitle, dateMeta })
      onTripCreated?.(code, 'overview')
    } catch (err) {
      setFormError(err.message || 'Could not create trip.')
    } finally {
      setManualSubmitting(false)
    }
  }

  const handleCheckFeasibility = async () => {
    if (!aiDestination.trim()) {
      setFormError('Please enter a destination first to check feasibility.')
      return
    }
    setFormError('')
    setFeasibilityLoading(true)
    setFeasibilityResult(null)
    try {
      const monthLabel = startDate
        ? new Date(startDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
        : 'Upcoming Month'
      const res = await api.checkTripFeasibility({
        destination: aiDestination.trim(),
        origin: origin.trim() || 'New Delhi, India',
        durationDays: Number(durationDays) || 5,
        travelersCount: Number(maxTravelers) || 2,
        budget: Number(budget) || 25000,
        currency,
        travelTime: monthLabel,
        travelStyle,
      })
      if (res?.data) setFeasibilityResult(res.data)
    } catch (err) {
      setFormError(err.message || 'Failed to check trip feasibility.')
    } finally {
      setFeasibilityLoading(false)
    }
  }

  const handleDiscoverWithScout = async (useNaturalLanguage = false) => {
    setFormError('')
    setScoutLoading(true)
    setScoutDestinations([])
    setScoutMessage('')
    setScoutQuestions([])

    try {
      const monthLabel = startDate
        ? new Date(startDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
        : 'Upcoming Month'

      if (useNaturalLanguage && customPrompt.trim()) {
        const res = await api.customDestinationScout({
          userQuery: customPrompt.trim(),
          currentLocation: origin.trim() || 'New Delhi, India',
          durationDays: Number(durationDays) || 5,
          travelersCount: Number(maxTravelers) || 2,
          budget: Number(budget) || 25000,
          currency,
          tripScope,
          includePreviousLocations: true,
        })
        const data = res?.data || {}
        setScoutMessage(data.aiMessage || '')
        if (data.needsClarification && Array.isArray(data.questions)) {
          setScoutQuestions(data.questions)
        }
        if (Array.isArray(data.destinations)) {
          setScoutDestinations(data.destinations)
        }
      } else {
        const res = await api.discoverDestinations({
          currentLocation: origin.trim() || 'New Delhi, India',
          budget: Number(budget) || 25000,
          currency,
          durationDays: Number(durationDays) || 5,
          travelStyle,
          travelGroup: `${maxTravelers} Travelers`,
          travelersCount: Number(maxTravelers) || 2,
          tripScope,
          seasonOrMonth: monthLabel,
          interests: selectedInterests,
        })
        if (Array.isArray(res?.data?.destinations)) {
          setScoutDestinations(res.data.destinations)
        }
      }
    } catch (err) {
      setFormError(err.message || 'AI Scout failed to find destinations.')
    } finally {
      setScoutLoading(false)
    }
  }

  const handleAnswerClarification = async () => {
    const answerPairs = Object.entries(clarificationAnswers)
      .map(([qId, ans]) => {
        const qObj = scoutQuestions.find((q) => q.id === qId)
        return qObj ? `${qObj.question} -> ${ans}` : ans
      })
      .join('; ')
    if (!answerPairs) return
    setCustomPrompt((prev) => `${prev}. Preferences: ${answerPairs}`)
    setClarificationAnswers({})
    setScoutQuestions([])
    setScoutLoading(true)
    try {
      const res = await api.customDestinationScout({
        userQuery: `${customPrompt}. Preferences: ${answerPairs}`,
        currentLocation: origin.trim() || 'New Delhi, India',
        durationDays: Number(durationDays) || 5,
        travelersCount: Number(maxTravelers) || 2,
        budget: Number(budget) || 25000,
        currency,
        tripScope,
      })
      const data = res?.data || {}
      setScoutMessage(data.aiMessage || '')
      if (Array.isArray(data.destinations)) setScoutDestinations(data.destinations)
    } catch (err) {
      setFormError(err.message || 'Failed to refine destinations.')
    } finally {
      setScoutLoading(false)
    }
  }

  const handleBuildAiTrip = async (chosenDest) => {
    const destTitle = (chosenDest || aiDestination || '').trim()
    if (!destTitle) {
      setFormError('Please enter or select a destination to build your AI trip.')
      return
    }
    setFormError('')
    const dateMeta = validateDatesAndOverlap(destTitle)
    if (!dateMeta) return

    const resolvedCur = resolveTripCurrency({
      destination: destTitle,
      origin,
    })
    const normalizedBudget =
      currency !== resolvedCur
        ? convertAmount(budget, currency, resolvedCur, usdToInr)
        : Number(budget) || 25000

    const monthLabel = startDate
      ? new Date(startDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : 'Upcoming Month'

    setBuildingAiTrip(true)
    setBuildingDestinationName(destTitle)

    try {
      const res = await api.createFullTrip({
        destination: destTitle,
        origin: origin.trim() || 'New Delhi, India',
        durationDays: dateMeta.days,
        budget: normalizedBudget,
        currency: resolvedCur,
        travelStyle,
        interests: selectedInterests,
        travelGroup: `${Number(maxTravelers) || 2} Travelers`,
        monthOrDates: monthLabel,
      })

      if (!res?.data) {
        throw new Error('AI agents could not compile the trip plan.')
      }

      const code = await createBackendAndLocalTrip({
        destTitle,
        dateMeta,
        aiPayload: {
          ...res.data,
          monthOrDates: monthLabel,
        },
      })

      try {
        confetti({
          particleCount: 70,
          spread: 65,
          origin: { y: 0.6 },
          colors: ['#C1121F', '#F5B82E', '#ec4899', '#ffffff'],
        })
      } catch {}

      onTripCreated?.(code, 'itinerary')
    } catch (err) {
      setFormError(err.message || 'Failed to build AI trip. Please try again.')
    } finally {
      setBuildingAiTrip(false)
      setBuildingDestinationName('')
    }
  }

  const toggleInterest = (item) => {
    setSelectedInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => !buildingAiTrip && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-gradient-to-br from-[#FFFDF8] via-[#FAF3E4] to-[#F5E6CC] border border-[#C1121F]/25 rounded-3xl p-5 sm:p-6 shadow-2xl relative text-[#1A1816] w-full max-h-[92vh] overflow-y-auto transition-all ${
          createMode === 'ai' ? 'max-w-3xl' : 'max-w-md'
        }`}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#1A1816]/10 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#C1121F] text-[#FDF0D5] flex items-center justify-center shadow-sm">
              {createMode === 'ai' ? <Sparkles className="w-4 h-4" /> : <Compass className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-brand font-black text-lg text-[#1A1816] leading-tight">
                Create a New Trip
              </h3>
              <p className="text-[11px] text-[#1A1816]/65 font-medium">
                Plan manually or let our Multi-Agent AI craft your complete itinerary
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={buildingAiTrip}
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#C1121F]/10 hover:bg-[#C1121F]/20 text-[#C1121F] font-bold text-xs flex items-center justify-center cursor-pointer disabled:opacity-40"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher: With AI vs Manual */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#1A1816]/8 mb-4 text-xs font-bold">
          <button
            type="button"
            disabled={buildingAiTrip}
            onClick={() => {
              setCreateMode('ai')
              setFormError('')
            }}
            className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
              createMode === 'ai'
                ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-[#FDF0D5] shadow-sm'
                : 'text-[#1A1816]/70 hover:text-[#1A1816]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>With AI</span>
          </button>
          <button
            type="button"
            disabled={buildingAiTrip}
            onClick={() => {
              setCreateMode('manual')
              setFormError('')
            }}
            className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
              createMode === 'manual'
                ? 'bg-white text-[#C1121F] shadow-sm'
                : 'text-[#1A1816]/70 hover:text-[#1A1816]'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>Manual</span>
          </button>
        </div>

        {/* Error Alert */}
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* ════════════════════ MODE 1: MANUAL ════════════════════ */}
        {createMode === 'manual' && (
          <form onSubmit={handleManualSubmit} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                Trip Destination
              </label>
              <input
                type="text"
                value={manualDestination}
                onChange={(e) => {
                  setManualDestination(e.target.value)
                  if (formError) setFormError('')
                }}
                placeholder="e.g. Zanskar Valley, Ladakh"
                className="w-full px-3 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  min={todayISO}
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value)
                    if (formError) setFormError('')
                  }}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                  Days
                </label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={durationDays}
                  onChange={(e) => {
                    setDurationDays(e.target.value)
                    if (formError) setFormError('')
                  }}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                  Max Crew
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={maxTravelers}
                  onChange={(e) => setMaxTravelers(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-[#FAF0DC] hover:bg-[#F5E7CE] border border-[#C1121F]/20 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={manualSubmitting}
                className="px-5 py-2 rounded-full bg-[#C1121F] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm hover:bg-[#9E1B32] cursor-pointer disabled:opacity-60"
              >
                {manualSubmitting ? 'Creating...' : 'Create Trip'}
              </button>
            </div>
          </form>
        )}

        {/* ════════════════════ MODE 2: WITH AI ════════════════════ */}
        {createMode === 'ai' && (
          <div className="space-y-4 text-xs">
            {/* AI Full Trip Building Overlay Banner */}
            {buildingAiTrip && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#C1121F]/10 via-amber-50 to-rose-50 border border-[#C1121F]/30 flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-[#C1121F] animate-spin shrink-0" />
                <div>
                  <p className="font-bold text-[#1A1816]">
                    Building your complete AI Trip for {buildingDestinationName}...
                  </p>
                  <p className="text-[11px] text-[#1A1816]/70 mt-0.5">
                    AgentVoyager, AgentConcierge, AgentPacker & AgentFinancier are preparing your itinerary, stays, packing list & budget. Redirecting automatically...
                  </p>
                </div>
              </div>
            )}

            {/* Schedule, Origin, Budget & Crew Grid */}
            <div className="p-3.5 rounded-2xl bg-white/85 border border-[#C1121F]/15 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                    Starting From
                  </label>
                  <input
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="e.g. New Delhi, India"
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    min={todayISO}
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value)
                      if (formError) setFormError('')
                    }}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                      Days
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={durationDays}
                      onChange={(e) => setDurationDays(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                      Travelers
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={maxTravelers}
                      onChange={(e) => setMaxTravelers(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                    Total Budget ({currency === 'INR' ? '₹ INR' : '$ USD'})
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="100"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                    />
                    {getInrConversionLabel(budget, currency, usdToInr) && (
                      <span className="shrink-0 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg">
                        {getInrConversionLabel(budget, currency, usdToInr)}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                    Travel Style
                  </label>
                  <select
                    value={travelStyle}
                    onChange={(e) => setTravelStyle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                  >
                    {STYLE_OPTIONS.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Interests */}
              <div>
                <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1.5">
                  Interests
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {INTEREST_OPTIONS.map((item) => {
                    const active = selectedInterests.includes(item)
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleInterest(item)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#C1121F] text-[#FDF0D5] border-[#C1121F]'
                            : 'bg-white text-[#1A1816]/75 border-[#1A1816]/15 hover:border-[#C1121F]/40'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Destination Sub-mode Toggle */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAiSubMode('direct')}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  aiSubMode === 'direct'
                    ? 'bg-white border-[#C1121F] text-[#C1121F] shadow-xs'
                    : 'bg-white/50 border-[#1A1816]/10 text-[#1A1816]/65 hover:bg-white'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>I Know My Destination</span>
              </button>
              <button
                type="button"
                onClick={() => setAiSubMode('scout')}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  aiSubMode === 'scout'
                    ? 'bg-white border-[#C1121F] text-[#C1121F] shadow-xs'
                    : 'bg-white/50 border-[#1A1816]/10 text-[#1A1816]/65 hover:bg-white'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Suggest Places with AI Scout</span>
              </button>
            </div>

            {/* Sub-mode A: Direct Destination + Feasibility Check + Build */}
            {aiSubMode === 'direct' && (
              <div className="p-3.5 rounded-2xl bg-white/90 border border-[#C1121F]/15 space-y-3">
                <div>
                  <label className="block font-bold text-[#1A1816] uppercase text-[10px] mb-1">
                    Destination
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={aiDestination}
                      onChange={(e) => {
                        setAiDestination(e.target.value)
                        setFeasibilityResult(null)
                        if (formError) setFormError('')
                      }}
                      placeholder="e.g. Manali, Himachal Pradesh or Bali, Indonesia"
                      className="flex-1 px-3 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/25 text-xs font-semibold focus:outline-none focus:border-[#C1121F]"
                    />
                    <button
                      type="button"
                      onClick={handleCheckFeasibility}
                      disabled={feasibilityLoading || buildingAiTrip || !aiDestination.trim()}
                      className="px-3.5 py-2 rounded-xl bg-[#FAF0DC] hover:bg-[#F5E7CE] border border-[#C1121F]/25 text-[#1A1816] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {feasibilityLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5 text-[#C1121F]" />
                      )}
                      <span>Check Budget Fit</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {['Manali, India', 'Goa, India', 'Jaipur, India', 'Rishikesh, India', 'Dubai, UAE'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setAiDestination(preset)
                          setFeasibilityResult(null)
                        }}
                        className="px-2 py-0.5 rounded-md bg-[#FAF2E3] hover:bg-[#F5E5C9] text-[10.5px] font-semibold text-[#1A1816]/80 cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Feasibility Result Card */}
                {feasibilityResult && (
                  <div
                    className={`p-3 rounded-xl border space-y-1.5 ${
                      feasibilityResult.feasibleStatus === 'impossible'
                        ? 'bg-rose-50 border-rose-300 text-rose-900'
                        : feasibilityResult.feasibleStatus === 'tight'
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold flex items-center gap-1.5">
                        {feasibilityResult.feasibleStatus === 'impossible' ? (
                          <XCircle className="w-4 h-4 text-rose-600" />
                        ) : feasibilityResult.feasibleStatus === 'tight' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                        <span>{feasibilityResult.headline}</span>
                      </span>
                      {feasibilityResult.comfortableBudget && (
                        <button
                          type="button"
                          onClick={() => setBudget(feasibilityResult.comfortableBudget)}
                          className="text-[10px] font-bold underline cursor-pointer shrink-0"
                        >
                          Set {formatMoney(feasibilityResult.comfortableBudget, currency)}
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] opacity-90">{feasibilityResult.verdictExplanation}</p>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={buildingAiTrip}
                    onClick={onClose}
                    className="px-4 py-2 rounded-full bg-[#FAF0DC] hover:bg-[#F5E7CE] border border-[#C1121F]/20 font-bold text-xs cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={buildingAiTrip || !aiDestination.trim()}
                    onClick={() => handleBuildAiTrip(aiDestination)}
                    className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#C1121F] via-[#9E1B32] to-[#780000] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {buildingAiTrip ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Building AI Trip...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Build Trip & Itinerary</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Sub-mode B: AI Scout Destination Discovery */}
            {aiSubMode === 'scout' && (
              <div className="p-3.5 rounded-2xl bg-white/90 border border-[#C1121F]/15 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {[
                      { id: 'domestic', label: 'Domestic' },
                      { id: 'international', label: 'International' },
                      { id: 'both', label: 'Both' },
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setTripScope(s.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          tripScope === s.id
                            ? 'bg-[#C1121F] text-[#FDF0D5]'
                            : 'bg-[#FAF2E3] text-[#1A1816]/75'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDiscoverWithScout(false)}
                    disabled={scoutLoading || buildingAiTrip}
                    className="px-3.5 py-1.5 rounded-full bg-[#C1121F] text-[#FDF0D5] font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {scoutLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Compass className="w-3.5 h-3.5" />
                    )}
                    <span>Discover Top Places</span>
                  </button>
                </div>

                {/* Natural language Hinglish/English prompt */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Or describe vibe in English/Hinglish (e.g. 'peaceful snow hills with cozy cafes')"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/20 text-xs focus:outline-none focus:border-[#C1121F]"
                  />
                  <button
                    type="button"
                    onClick={() => handleDiscoverWithScout(true)}
                    disabled={scoutLoading || buildingAiTrip || !customPrompt.trim()}
                    className="px-3.5 py-2 rounded-xl bg-[#1A1816] text-[#FDF0D5] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Ask AI</span>
                  </button>
                </div>

                {scoutMessage && (
                  <div className="p-2.5 rounded-xl bg-[#FAF2E3] border border-[#C1121F]/15 text-[11px] font-medium text-[#1A1816]">
                    {scoutMessage}
                  </div>
                )}

                {scoutQuestions.length > 0 && (
                  <div className="space-y-2 p-2.5 rounded-xl bg-white border border-[#C1121F]/20">
                    {scoutQuestions.map((q) => (
                      <div key={q.id} className="space-y-1">
                        <p className="font-bold text-[11px]">{q.question}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(q.options || []).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setClarificationAnswers((prev) => ({ ...prev, [q.id]: opt }))
                              }
                              className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
                                clarificationAnswers[q.id] === opt
                                  ? 'bg-[#C1121F] text-white border-[#C1121F]'
                                  : 'bg-[#FFFDF8] border-[#1A1816]/15'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={handleAnswerClarification}
                      className="px-3 py-1.5 rounded-lg bg-[#C1121F] text-white font-bold text-[11px] cursor-pointer"
                    >
                      Get Personalized Places
                    </button>
                  </div>
                )}

                {/* Scout Results */}
                {scoutDestinations.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {scoutDestinations.map((dest) => {
                      const destLabel = dest.country ? `${dest.name}, ${dest.country}` : dest.name
                      return (
                        <div
                          key={dest.id || dest.name}
                          className="p-3 rounded-xl bg-[#FFFDF8] border border-[#C1121F]/20 flex flex-col justify-between gap-2 shadow-2xs"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-sm text-[#1A1816]">
                                {dest.heroEmoji} {dest.name}
                              </span>
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                {dest.matchScore}% Match
                              </span>
                            </div>
                            <p className="text-[11px] text-[#1A1816]/70 mt-0.5">{dest.tagline}</p>
                            {dest.estimatedBudget?.amount && (
                              <p className="text-[11px] font-bold text-[#C1121F] mt-1">
                                Est: {formatMoney(dest.estimatedBudget.amount, dest.estimatedBudget.currency || currency)}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={buildingAiTrip}
                            onClick={() => handleBuildAiTrip(destLabel)}
                            className="w-full py-1.5 px-3 rounded-lg bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <span>Select & Build AI Trip</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
