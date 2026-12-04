import React, { useState, useEffect } from 'react';
import {
  Compass,
  MapPin,
  DollarSign,
  Calendar,
  Users,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Sun,
  Plane,
  Loader2,
  Globe,
  Building2,
  MessageSquare,
  HelpCircle,
  CheckCircle2,
  Send,
  RotateCcw,
  Plus,
  Minus,
  Navigation,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  CloudSun
} from 'lucide-react';
import { api } from '../../services/aiApi';
import {
  DEFAULT_USD_TO_INR,
  convertAmount,
  getInrConversionLabel,
  resolveTripCurrency
} from '../../utils/currency';

export default function DestinationScout({
  currency,
  setCurrency,
  usdToInr = DEFAULT_USD_TO_INR,
  onSelectDestination,
  onGenerateFullTrip,
  isLoadingTrip
}) {
  // Mode Switcher: 'scout' (AI recommends places) vs 'direct' (User enters chosen place + feasibility check)
  const [planningMode, setPlanningMode] = useState('scout');

  // 1. Core Search Parameters
  const [directDestination, setDirectDestination] = useState('');
  const [currentLocation, setCurrentLocation] = useState('Delhi, India');
  const [budget, setBudget] = useState(25000);
  const [durationDays, setDurationDays] = useState(5);
  const [travelersCount, setTravelersCount] = useState(2);
  const [tripScope, setTripScope] = useState('domestic'); // 'domestic' | 'international' | 'both'
  const [includePreviousLocations, setIncludePreviousLocations] = useState(false);
  const [travelStyle, setTravelStyle] = useState('Balanced Explorer');
  const [seasonOrMonth, setSeasonOrMonth] = useState('Upcoming Month');
  const [specificDatesOrTime, setSpecificDatesOrTime] = useState('');
  const [selectedInterests, setSelectedInterests] = useState([
    'Sightseeing',
    'Local Food & Dining',
    'Cultural Heritage',
    'Scenic Nature'
  ]);

  // Direct Place Pre-Flight Feasibility State
  const [feasibilityLoading, setFeasibilityLoading] = useState(false);
  const [feasibilityResult, setFeasibilityResult] = useState(null);
  const [feasibilityError, setFeasibilityError] = useState(null);

  // Previous Trips tracking
  const [pastDestinations, setPastDestinations] = useState([]);

  // Results & Standard Scout State
  const [loading, setLoading] = useState(false);
  const [destinations, setDestinations] = useState([]);
  const [error, setError] = useState(null);

  // 2. Natural Language Interactive Refinement State
  const [isCustomModeOpen, setIsCustomModeOpen] = useState(false);
  const [customUserQuery, setCustomUserQuery] = useState('');
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState(null);
  const [customResult, setCustomResult] = useState(null); // { needsClarification, aiMessage, extractedSpecs, questions, destinations }
  const [clarificationAnswers, setClarificationAnswers] = useState({});
  const [conversationHistory, setConversationHistory] = useState([]);

  // Fetch previous trips on mount to extract past destinations
  useEffect(() => {
    async function loadPastTrips() {
      try {
        const res = await api.getSavedTrips();
        if (res && res.data && Array.isArray(res.data)) {
          const names = res.data
            .map((t) => t.destination || (t.itinerary && t.itinerary.destination))
            .filter(Boolean);
          const unique = [...new Set(names)];
          setPastDestinations(unique);
        }
      } catch (e) {
        // Fallback gracefully
        console.warn('Could not load saved trips for exclusion:', e);
      }
    }
    loadPastTrips();
  }, []);

  // Automatically switch currency between INR (Indian) and USD (International)
  // and convert budget seamlessly so numbers never stay mismatched.
  useEffect(() => {
    const nextCurrency = resolveTripCurrency({
      planningMode,
      tripScope,
      destination: planningMode === 'direct' ? directDestination : '',
      origin: currentLocation
    });

    if (nextCurrency !== currency && setCurrency) {
      setCurrency(nextCurrency);
      setBudget((prev) => convertAmount(prev, currency, nextCurrency, usdToInr));
    }
  }, [planningMode, tripScope, directDestination, currentLocation, currency, setCurrency, usdToInr]);

  const interestOptions = [
    'Sightseeing',
    'Local Food & Dining',
    'Cultural Heritage',
    'Scenic Nature',
    'Beaches & Watersports',
    'Nightlife & Clubs',
    'Hiking & Adventure',
    'Shopping & Bazaars',
    'Art & Architecture',
    'Spa & Wellness'
  ];

  const popularOrigins = [
    'Delhi, India',
    'Mumbai, India',
    'Bangalore, India',
    'New York, USA',
    'London, UK',
    'Dubai, UAE',
    'Singapore'
  ];

  const popularDirectDestinations = [
    'Vrindavan, India',
    'Manali, Himachal Pradesh',
    'Goa, India',
    'Jaipur, India',
    'Dubai, UAE',
    'Bali, Indonesia'
  ];

  const effectiveTravelTime = specificDatesOrTime.trim()
    ? `${seasonOrMonth} (${specificDatesOrTime.trim()})`
    : seasonOrMonth;

  // Pre-flight Budget & Seasonal Time Feasibility Check for User's Chosen Place
  const handleCheckFeasibility = async (e, overrideBudget = null) => {
    if (e) e.preventDefault();
    if (!directDestination.trim()) {
      setFeasibilityError('Please enter the destination/place you want to visit.');
      return;
    }

    const activeBudget = overrideBudget !== null ? Number(overrideBudget) : Number(budget);
    setFeasibilityLoading(true);
    setFeasibilityError(null);
    setFeasibilityResult(null);

    try {
      const res = await api.checkTripFeasibility({
        destination: directDestination.trim(),
        origin: currentLocation,
        durationDays: Number(durationDays),
        travelersCount: Number(travelersCount),
        budget: activeBudget,
        currency,
        travelTime: effectiveTravelTime,
        travelStyle
      });

      if (res.data) {
        setFeasibilityResult(res.data);
      } else {
        throw new Error('Could not complete feasibility check');
      }
    } catch (err) {
      console.error('Feasibility check error:', err);
      setFeasibilityError(err.message || 'Failed to check trip feasibility. Please try again.');
    } finally {
      setFeasibilityLoading(false);
    }
  };

  const handleInterestToggle = (interest) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter((i) => i !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  // Standard Scout Handler
  const handleDiscover = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await api.discoverDestinations({
        currentLocation,
        budget: Number(budget),
        currency,
        durationDays: Number(durationDays),
        travelersCount: Number(travelersCount),
        travelGroup: `${travelersCount} Traveler${travelersCount > 1 ? 's' : ''}`,
        tripScope,
        includePreviousLocations,
        previousDestinations: pastDestinations,
        travelStyle,
        seasonOrMonth,
        interests: selectedInterests
      });

      if (res.data && res.data.destinations) {
        setDestinations(res.data.destinations);
      } else {
        throw new Error('No destinations returned from AgentScout');
      }
    } catch (err) {
      console.error('Scout error:', err);
      setError(err.message || 'Failed to scout destinations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Natural Language Custom Refinement Handler
  const handleCustomRefine = async (queryText) => {
    const textToSend = queryText || customUserQuery;
    if (!textToSend || !textToSend.trim()) return;

    setCustomLoading(true);
    setCustomError(null);

    try {
      // Append current user query to conversation history
      const updatedHistory = [
        ...conversationHistory,
        { role: 'user', content: textToSend }
      ];

      const res = await api.customDestinationScout({
        userQuery: textToSend,
        currentLocation,
        durationDays: Number(durationDays),
        travelersCount: Number(travelersCount),
        budget: Number(budget),
        currency,
        tripScope,
        includePreviousLocations,
        previousDestinations: pastDestinations,
        conversationHistory: updatedHistory
      });

      if (res.data) {
        setCustomResult(res.data);
        setConversationHistory([
          ...updatedHistory,
          {
            role: 'assistant',
            content: res.data.aiMessage || 'Destinations scouted'
          }
        ]);
        setClarificationAnswers({});
      } else {
        throw new Error('Invalid response from AI Scout');
      }
    } catch (err) {
      console.error('Custom refine error:', err);
      setCustomError(err.message || 'Error processing custom preferences. Please try again.');
    } finally {
      setCustomLoading(false);
    }
  };

  // Handle answering clarification questions
  const handleSelectOption = (questionId, optionValue) => {
    setClarificationAnswers((prev) => ({
      ...prev,
      [questionId]: optionValue
    }));
  };

  const handleSubmitClarifications = (e) => {
    if (e) e.preventDefault();
    if (!customResult || !customResult.questions) return;

    // Compose consolidated answer text
    const answersSummary = customResult.questions
      .map((q) => {
        const ans = clarificationAnswers[q.id];
        return ans ? `${q.question}: ${ans}` : null;
      })
      .filter(Boolean)
      .join(' | ');

    if (!answersSummary) {
      setCustomError('Please choose or enter at least one clarification answer.');
      return;
    }

    handleCustomRefine(`Meri pasand yeh hai: ${answersSummary}`);
  };

  const handleResetCustom = () => {
    setCustomResult(null);
    setCustomUserQuery('');
    setClarificationAnswers({});
    setConversationHistory([]);
    setCustomError(null);
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-10 border border-[#C1121F]/20 bg-gradient-to-br from-white/95 via-pink-50/85 to-rose-100/70 shadow-xl backdrop-blur-xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 sm:w-96 h-72 sm:h-96 bg-pink-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 bg-rose-400/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C1121F]/10/90 border border-[#C1121F]/30 text-[#C1121F] text-xs font-bold uppercase tracking-wider mb-3 sm:mb-4 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#C1121F]" />
            AgentScout • Smart Geographic Intelligence
          </div>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-[#1A1816] tracking-tight leading-tight mb-3 sm:mb-4">
            Where should your next journey take you?
          </h1>
          <p className="text-[#1A1816]/70 text-sm sm:text-base leading-relaxed font-medium">
            Set your starting point, duration, travelers, and domestic or international preference. 
            AgentScout checks live transit corridors, seasonal weather, and budget constraints to curate your dream trip.
          </p>
        </div>
      </div>

      {/* Mode Switcher: Discover Places vs Plan User's Own Chosen Place */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setPlanningMode('scout')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3.5 ${
            planningMode === 'scout'
              ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white border-[#C1121F]/50 shadow-lg shadow-pink-500/25'
              : 'glass-panel bg-white/80 text-[#1A1816] border-[#C1121F]/20 hover:border-[#C1121F]/50'
          }`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            planningMode === 'scout' ? 'bg-white/20 text-white' : 'bg-[#C1121F]/10 text-[#C1121F]'
          }`}>
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold">Discover Destinations</div>
            <div className={`text-[11px] font-medium ${planningMode === 'scout' ? 'text-pink-100' : 'text-[#1A1816]/60'}`}>
              Not sure where to go? Let AI suggest best places
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setPlanningMode('direct')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3.5 ${
            planningMode === 'direct'
              ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white border-[#C1121F]/50 shadow-lg shadow-pink-500/25'
              : 'glass-panel bg-white/80 text-[#1A1816] border-[#C1121F]/20 hover:border-[#C1121F]/50'
          }`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            planningMode === 'direct' ? 'bg-white/20 text-white' : 'bg-[#C1121F]/10 text-[#C1121F]'
          }`}>
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold">Plan My Chosen Place (Apni Jagah Khud Dein)</div>
            <div className={`text-[11px] font-medium ${planningMode === 'direct' ? 'text-pink-100' : 'text-[#1A1816]/60'}`}>
              Enter your place, check budget & time feasibility, and build itinerary
            </div>
          </div>
        </button>
      </div>

      {/* Filter and Criteria Card */}
      <div className="glass-panel p-5 sm:p-8 border-[#C1121F]/20">
        <form onSubmit={planningMode === 'direct' ? handleCheckFeasibility : handleDiscover} className="space-y-6">
          {/* Direct Place Input (Shown when user chooses to enter place themselves) */}
          {planningMode === 'direct' && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-pink-50/90 to-rose-50/70 border border-[#C1121F]/30/80 space-y-3 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <label className="text-xs font-extrabold text-[#1A1816] flex items-center gap-1.5 uppercase tracking-wider">
                  <Navigation className="w-4 h-4 text-[#C1121F]" /> Destination / Place You Want To Visit
                </label>
                <span className="text-[11px] text-[#C1121F] font-semibold">
                  We will verify if your budget works for this place & timing
                </span>
              </div>
              <input
                type="text"
                value={directDestination}
                onChange={(e) => {
                  setDirectDestination(e.target.value);
                  if (feasibilityResult) setFeasibilityResult(null);
                }}
                placeholder="e.g., Vrindavan, Manali, Goa, Dubai, Paris, Kyoto..."
                required
                className="w-full bg-white text-sm sm:text-base font-bold border-[#C1121F]/30 focus:border-[#C1121F]"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-[#1A1816]/60 uppercase mr-1">Quick pick:</span>
                {popularDirectDestinations.map((place) => (
                  <button
                    type="button"
                    key={place}
                    onClick={() => {
                      setDirectDestination(place);
                      setFeasibilityResult(null);
                    }}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-white hover:bg-[#C1121F]/10 text-[#780000] border border-[#C1121F]/20 font-semibold transition-colors cursor-pointer shadow-2xs"
                  >
                    {place}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            
            {/* 1. Origin / Starting Location */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#1A1816]/85 flex items-center gap-1.5 uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5 text-[#C1121F]" /> Starting Location (Origin)
              </label>
              <input
                type="text"
                value={currentLocation}
                onChange={(e) => setCurrentLocation(e.target.value)}
                placeholder="e.g., Delhi, Mumbai, New York"
                required
                className="w-full"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {popularOrigins.slice(0, 4).map((city) => (
                  <button
                    type="button"
                    key={city}
                    onClick={() => setCurrentLocation(city)}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-[#FAF2E3] hover:bg-[#C1121F]/10 text-[#C1121F] border border-[#C1121F]/20 font-medium transition-colors cursor-pointer"
                  >
                    {city.split(',')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Trip Duration in Days */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#1A1816]/85 flex items-center justify-between uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#C1121F]" /> Duration (Days)
                </span>
                <span className="text-xs text-[#C1121F] font-extrabold">{durationDays} Days</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDurationDays((d) => Math.max(1, Number(d) - 1))}
                  className="w-9 h-9 rounded-xl bg-[#C1121F]/10 hover:bg-pink-200 text-[#C1121F] flex items-center justify-center font-bold cursor-pointer transition-colors shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={durationDays}
                  onChange={(e) => setDurationDays(Math.max(1, Number(e.target.value)))}
                  className="w-full text-center font-bold text-[#1A1816]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setDurationDays((d) => Number(d) + 1)}
                  className="w-9 h-9 rounded-xl bg-[#C1121F]/10 hover:bg-pink-200 text-[#C1121F] flex items-center justify-center font-bold cursor-pointer transition-colors shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1 pt-1">
                {[2, 3, 5, 7, 10, 14].map((days) => (
                  <button
                    type="button"
                    key={days}
                    onClick={() => setDurationDays(days)}
                    className={`text-[10px] px-2 py-0.5 rounded-md font-semibold transition-all cursor-pointer ${
                      durationDays === days
                        ? 'bg-pink-600 text-white'
                        : 'bg-[#FAF2E3] hover:bg-[#C1121F]/10 text-[#C1121F] border border-[#C1121F]/20'
                    }`}
                  >
                    {days}d
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Number of People (Direct Number Input) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#1A1816]/85 flex items-center justify-between uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-rose-500" /> Travelers Count
                </span>
                <span className="text-xs text-rose-600 font-extrabold">{travelersCount} Person{travelersCount > 1 ? 's' : ''}</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTravelersCount((c) => Math.max(1, Number(c) - 1))}
                  className="w-9 h-9 rounded-xl bg-[#C1121F]/10 hover:bg-pink-200 text-[#C1121F] flex items-center justify-center font-bold cursor-pointer transition-colors shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={travelersCount}
                  onChange={(e) => setTravelersCount(Math.max(1, Number(e.target.value)))}
                  className="w-full text-center font-bold text-[#1A1816]"
                  placeholder="e.g. 2"
                  required
                />
                <button
                  type="button"
                  onClick={() => setTravelersCount((c) => Number(c) + 1)}
                  className="w-9 h-9 rounded-xl bg-[#C1121F]/10 hover:bg-pink-200 text-[#C1121F] flex items-center justify-center font-bold cursor-pointer transition-colors shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-[#1A1816]/60 font-medium">Enter total number of people traveling</p>
            </div>

            {/* 4. Target Budget */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#1A1816]/85 flex items-center justify-between uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600" /> Target Budget ({currency})
                </span>
                <span className="text-[10px] font-extrabold text-[#C1121F] bg-[#C1121F]/10 px-2 py-0.5 rounded-full">
                  {currency === 'INR' ? 'Indian (₹)' : 'Intl (USD)'}
                </span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={currency === 'USD' ? '50' : '500'}
                  max="1000000"
                  step={currency === 'USD' ? '50' : '500'}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full pl-8 font-semibold"
                  required
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C1121F] font-bold text-sm">
                  {currency === 'INR' ? '₹' : '$'}
                </span>
              </div>
              {currency === 'USD' ? (
                <p className="text-[11px] text-emerald-700 font-bold">
                  💱 {getInrConversionLabel(budget, 'USD', usdToInr) || `≈ ₹${Math.round(Number(budget) * usdToInr).toLocaleString('en-IN')} INR`} (1$ ≈ ₹{usdToInr})
                </p>
              ) : (
                <p className="text-[11px] text-[#1A1816]/60 font-medium">Total budget for all {travelersCount} travelers</p>
              )}
            </div>

          </div>

          {/* Row 2: In-Nation / International Scope & Previous Trips Checkbox (Scout mode only) */}
          {planningMode === 'scout' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 pt-2">
            
            {/* Trip Scope Selector (Domestic vs International vs Both) */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#1A1816]/85 uppercase tracking-wider flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#C1121F]" /> Destination Scope
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setTripScope('domestic')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                    tripScope === 'domestic'
                      ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white border-[#C1121F]/50 shadow-sm shadow-[#C1121F]/25'
                      : 'bg-white/80 hover:bg-[#FAF2E3] text-[#1A1816]/85 border-[#C1121F]/20'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>In-Nation (Domestic)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTripScope('international')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                    tripScope === 'international'
                      ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white border-[#C1121F]/50 shadow-sm shadow-[#C1121F]/25'
                      : 'bg-white/80 hover:bg-[#FAF2E3] text-[#1A1816]/85 border-[#C1121F]/20'
                  }`}
                >
                  <Plane className="w-4 h-4" />
                  <span>International</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTripScope('both')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                    tripScope === 'both'
                      ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white border-[#C1121F]/50 shadow-sm shadow-[#C1121F]/25'
                      : 'bg-white/80 hover:bg-[#FAF2E3] text-[#1A1816]/85 border-[#C1121F]/20'
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  <span>Both (Mix)</span>
                </button>
              </div>
            </div>

            {/* Previous Trips Checkbox & Exclusion Rule */}
            <div className="space-y-2 flex flex-col justify-between">
              <label className="text-xs font-bold text-[#1A1816]/85 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#C1121F]" /> Past Trips Preference
              </label>
              
              <div className="p-3 rounded-2xl bg-[#FAF2E3]/70 border border-[#C1121F]/20 flex items-start gap-3">
                <input
                  id="includePrevCheckbox"
                  type="checkbox"
                  checked={includePreviousLocations}
                  onChange={(e) => setIncludePreviousLocations(e.target.checked)}
                  className="mt-1 w-4 h-4 text-[#C1121F] rounded border-[#C1121F]/30 focus:ring-pink-500 cursor-pointer"
                />
                <label htmlFor="includePrevCheckbox" className="text-xs text-[#1A1816]/85 cursor-pointer font-medium leading-relaxed">
                  <span className="font-bold block text-[#1A1816]">
                    {includePreviousLocations
                      ? 'Include previously visited destinations in recommendations'
                      : 'Exclude places already visited in previous trips (Fresh places only)'}
                  </span>
                  {pastDestinations.length > 0 ? (
                    <span className="text-[11px] text-[#C1121F] block mt-0.5">
                      {pastDestinations.length} previous destination(s) recorded: {pastDestinations.slice(0, 3).join(', ')}
                      {pastDestinations.length > 3 ? ` +${pastDestinations.length - 3} more` : ''}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#1A1816]/60 block mt-0.5">
                      No saved trips found yet. New locations will be recommended.
                    </span>
                  )}
                </label>
              </div>
            </div>

          </div>
          )}

          {/* Row 3: Travel Style & Particular Travel Time / Month */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 pt-1">
            <div className="space-y-2">
              <label className="text-xs font-bold text-[#1A1816]/85 uppercase tracking-wider">
                Preferred Travel Style
              </label>
              <select
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value)}
                className="w-full cursor-pointer font-medium"
              >
                <option value="Balanced Explorer">Balanced Explorer (Culture + Leisure + Food)</option>
                <option value="Thrill & Outdoor Adventure">Thrill & Outdoor Adventure (Hiking, Sports)</option>
                <option value="Budget Backpacker">Budget Backpacker (Hostels, Cheap Transit, Street Food)</option>
                <option value="Luxury & Indulgence">Luxury & Relaxation (5-star resorts, Fine dining)</option>
                <option value="Peaceful Nature & Wellness">Peaceful Nature & Retreat (Mountains, Lakes, Spa)</option>
                <option value="Historic & Heritage Deep-Dive">Historic & Heritage Deep-Dive (Museums, Monuments)</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-[#1A1816]/85 uppercase tracking-wider flex items-center gap-1.5">
                <CloudSun className="w-3.5 h-3.5 text-amber-500" /> Particular Travel Time / Month
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={seasonOrMonth}
                  onChange={(e) => {
                    setSeasonOrMonth(e.target.value);
                    if (feasibilityResult) setFeasibilityResult(null);
                  }}
                  className="w-full cursor-pointer font-medium"
                >
                  <option value="Upcoming Month">Upcoming Month</option>
                  <option value="January (Winter)">January (Winter)</option>
                  <option value="February (Late Winter)">February (Late Winter)</option>
                  <option value="March (Spring / Holi)">March (Spring / Holi)</option>
                  <option value="April (Spring)">April (Spring)</option>
                  <option value="May (Early Summer)">May (Early Summer)</option>
                  <option value="June (Summer Holiday)">June (Summer Holiday)</option>
                  <option value="July (Monsoon)">July (Monsoon)</option>
                  <option value="August (Monsoon / Long Weekend)">August (Monsoon)</option>
                  <option value="September (Post-Monsoon)">September (Post-Monsoon)</option>
                  <option value="October (Autumn / Festive)">October (Autumn / Festive)</option>
                  <option value="November (Pleasant / Diwali)">November (Diwali / Pleasant)</option>
                  <option value="December (Christmas & New Year Peak)">December (Christmas / NY Peak)</option>
                  <option value="Spring Blossoms (March - May)">Spring (Mar - May)</option>
                  <option value="Summer Sunshine (June - August)">Summer (Jun - Aug)</option>
                  <option value="Winter Wonderland (Dec - Feb)">Winter (Dec - Feb)</option>
                </select>
                <input
                  type="text"
                  value={specificDatesOrTime}
                  onChange={(e) => {
                    setSpecificDatesOrTime(e.target.value);
                    if (feasibilityResult) setFeasibilityResult(null);
                  }}
                  placeholder="Optional exact dates (e.g. 24-28 Dec)"
                  className="w-full text-xs font-medium"
                />
              </div>
            </div>
          </div>

          {/* Interests Pills */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold text-[#1A1816]/85 uppercase tracking-wider">
                What experiences do you love?
              </label>
              <span className="text-[11px] text-[#C1121F] font-semibold">Select all that apply</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {interestOptions.map((interest) => {
                const isSelected = selectedInterests.includes(interest);
                return (
                  <button
                    type="button"
                    key={interest}
                    onClick={() => handleInterestToggle(interest)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white shadow-sm shadow-pink-500/25 border border-[#C1121F]/50'
                        : 'bg-white/80 text-[#1A1816]/85 border border-[#C1121F]/20 hover:border-[#C1121F]/30 hover:bg-[#FAF2E3]/70'
                    }`}
                  >
                    {isSelected && <span className="mr-1 text-white">✓</span>}
                    {interest}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#1A1816]/10">
            {planningMode === 'scout' ? (
              <button
                type="button"
                onClick={() => setIsCustomModeOpen(!isCustomModeOpen)}
                className="text-xs text-[#C1121F] hover:text-[#1A1816] font-bold flex items-center gap-2 px-3 py-2 rounded-xl bg-[#FAF2E3] hover:bg-[#C1121F]/10 border border-[#C1121F]/20 transition-colors cursor-pointer w-full sm:w-auto justify-center"
              >
                <MessageSquare className="w-4 h-4 text-[#C1121F]" />
                <span>
                  {isCustomModeOpen
                    ? 'Hide Natural Language Mode'
                    : 'Want specific places? Explain in your own language (अपनी भाषा में समझाएं)'}
                </span>
              </button>
            ) : (
              <p className="text-xs text-[#1A1816]/70 font-medium">
                Step 1: Check whether <strong className="text-[#C1121F]">{budget} {currency}</strong> is feasible for <strong className="text-[#1A1816]">{directDestination || 'your chosen place'}</strong> in <strong className="text-[#1A1816]">{effectiveTravelTime}</strong>.
              </p>
            )}

            {planningMode === 'direct' ? (
              <button
                type="submit"
                disabled={feasibilityLoading || isLoadingTrip}
                className="btn-primary w-full sm:w-auto px-8 py-3 text-base shadow-lg"
              >
                {feasibilityLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Checking Budget & Season...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-5 h-5" />
                    <span>Check Budget & Time Feasibility</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full sm:w-auto px-8 py-3 text-base shadow-lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>AgentScout Discovering Destinations...</span>
                  </>
                ) : (
                  <>
                    <Compass className="w-5 h-5" />
                    <span>Discover Dream Destinations</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Direct Place Feasibility Error */}
      {planningMode === 'direct' && feasibilityError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-sm flex items-center gap-3 shadow-sm">
          <span className="text-lg">⚠️</span>
          <span className="font-medium">{feasibilityError}</span>
        </div>
      )}

      {/* Direct Place Pre-Flight Budget & Time Feasibility Report */}
      {planningMode === 'direct' && feasibilityResult && (
        <div
          className={`glass-panel p-5 sm:p-8 shadow-xl space-y-5 animate-fadeIn border-2 ${
            feasibilityResult.feasibleStatus === 'impossible'
              ? 'border-rose-400 bg-rose-50/90'
              : feasibilityResult.feasibleStatus === 'tight'
              ? 'border-amber-400 bg-amber-50/90'
              : 'border-emerald-400 bg-emerald-50/85'
          }`}
        >
          {/* Verdict Header */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-black/10 pb-4">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  feasibilityResult.feasibleStatus === 'impossible'
                    ? 'bg-rose-200 text-rose-700'
                    : feasibilityResult.feasibleStatus === 'tight'
                    ? 'bg-amber-200 text-amber-800'
                    : 'bg-emerald-200 text-emerald-700'
                }`}
              >
                {feasibilityResult.feasibleStatus === 'impossible' ? (
                  <XCircle className="w-6 h-6" />
                ) : feasibilityResult.feasibleStatus === 'tight' ? (
                  <AlertTriangle className="w-6 h-6" />
                ) : (
                  <CheckCircle2 className="w-6 h-6" />
                )}
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                      feasibilityResult.feasibleStatus === 'impossible'
                        ? 'bg-rose-600 text-white'
                        : feasibilityResult.feasibleStatus === 'tight'
                        ? 'bg-amber-600 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {feasibilityResult.feasibleStatus === 'impossible'
                      ? 'Not Possible In This Budget'
                      : feasibilityResult.feasibleStatus === 'tight'
                      ? 'Tight Budget — Achievable with Compromises'
                      : 'Possible & Verified'}
                  </span>
                  {feasibilityResult.seasonAnalysis?.seasonType && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/90 text-[#1A1816] border border-gray-200">
                      🗓️ {feasibilityResult.seasonAnalysis.seasonType}
                    </span>
                  )}
                </div>

                <h2 className="text-lg sm:text-xl font-extrabold text-[#1A1816]">
                  {feasibilityResult.headline}
                </h2>
                <p className="text-xs sm:text-sm text-[#1A1816]/85 font-medium leading-relaxed">
                  {feasibilityResult.verdictExplanation}
                </p>
              </div>
            </div>

            <div className="flex sm:flex-row md:flex-col gap-3 md:items-end shrink-0 bg-white/80 p-3 rounded-2xl border border-black/10">
              <div>
                <span className="text-[10px] uppercase text-[#1A1816]/60 font-bold block">Your Budget</span>
                <span className="text-base font-extrabold text-[#1A1816]">
                  {feasibilityResult.userBudget} {feasibilityResult.currency || currency}
                </span>
                {getInrConversionLabel(feasibilityResult.userBudget, feasibilityResult.currency || currency, usdToInr) && (
                  <span className="text-[10px] font-bold text-[#C1121F] block">
                    {getInrConversionLabel(feasibilityResult.userBudget, feasibilityResult.currency || currency, usdToInr)}
                  </span>
                )}
              </div>
              <div>
                <span className="text-[10px] uppercase text-[#1A1816]/60 font-bold block">Minimum Required</span>
                <span className="text-base font-extrabold text-emerald-700">
                  ~{feasibilityResult.minimumRequiredBudget} {feasibilityResult.currency || currency}
                </span>
                {getInrConversionLabel(feasibilityResult.minimumRequiredBudget, feasibilityResult.currency || currency, usdToInr) && (
                  <span className="text-[10px] font-bold text-emerald-800 block">
                    {getInrConversionLabel(feasibilityResult.minimumRequiredBudget, feasibilityResult.currency || currency, usdToInr)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Season & Weather Impact for That Particular Time */}
          {feasibilityResult.seasonAnalysis && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-white/85 border border-black/10 space-y-1">
                <div className="font-bold text-[#1A1816] flex items-center gap-1.5">
                  <CloudSun className="w-4 h-4 text-amber-500" />
                  <span>Weather & Accessibility ({effectiveTravelTime})</span>
                </div>
                <p className="text-[#1A1816]/85 font-medium leading-relaxed">
                  {feasibilityResult.seasonAnalysis.weatherSummary}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/85 border border-black/10 space-y-1">
                <div className="font-bold text-[#1A1816] flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-[#C1121F]" />
                  <span>Seasonal Price Impact</span>
                </div>
                <p className="text-[#1A1816]/85 font-medium leading-relaxed">
                  {feasibilityResult.seasonAnalysis.priceImpact}
                </p>
              </div>
            </div>
          )}

          {/* Realistic Cost Breakdown */}
          {feasibilityResult.costBreakdown && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1A1816]/85 block">
                Minimum Realistic Breakdown ({durationDays} Days, {travelersCount} Traveler{travelersCount > 1 ? 's' : ''}):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {[
                  { label: 'Transit from Origin', item: feasibilityResult.costBreakdown.roundTripTransit },
                  { label: 'Stays & Lodging', item: feasibilityResult.costBreakdown.stays },
                  { label: 'Food & Meals', item: feasibilityResult.costBreakdown.food },
                  { label: 'Local Transit & Entry', item: feasibilityResult.costBreakdown.localTransitAndActivities }
                ].map((cat, idx) =>
                  cat.item ? (
                    <div key={idx} className="p-3 rounded-2xl bg-white/90 border border-black/10 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-[#1A1816]/60 block">{cat.label}</span>
                      <span className="text-sm font-extrabold text-[#1A1816] block">
                        ~{cat.item.amount} {feasibilityResult.currency || currency}
                      </span>
                      {getInrConversionLabel(cat.item.amount, feasibilityResult.currency || currency, usdToInr) && (
                        <span className="text-[10px] font-bold text-[#C1121F] block">
                          {getInrConversionLabel(cat.item.amount, feasibilityResult.currency || currency, usdToInr)}
                        </span>
                      )}
                      <span className="text-[11px] text-[#1A1816]/70 font-medium block leading-snug">
                        {cat.item.note}
                      </span>
                    </div>
                  ) : null
                )}
              </div>
            </div>
          )}

          {/* Suggestions & Cheaper Dates */}
          {feasibilityResult.suggestions && feasibilityResult.suggestions.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-white/80 border border-black/10 text-xs space-y-1.5">
              <strong className="text-[#1A1816] block">💡 Smart Recommendations:</strong>
              <ul className="list-disc list-inside space-y-1 text-[#1A1816]/85 font-medium">
                {feasibilityResult.suggestions.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
              {feasibilityResult.cheaperAlternativeDates && (
                <p className="text-[#780000] font-semibold pt-1">
                  🗓️ Best value alternative timing: {feasibilityResult.cheaperAlternativeDates}
                </p>
              )}
            </div>
          )}

          {/* Action Buttons Based on Feasibility Verdict */}
          <div className="flex flex-col sm:flex-row flex-wrap items-center justify-end gap-3 pt-2 border-t border-black/10">
            {feasibilityResult.feasibleStatus === 'impossible' && feasibilityResult.minimumRequiredBudget && (
              <button
                type="button"
                onClick={() => {
                  const minBudget = Number(feasibilityResult.minimumRequiredBudget);
                  setBudget(minBudget);
                  handleCheckFeasibility(null, minBudget);
                }}
                className="btn-primary text-xs py-2.5 px-5 shadow-md w-full sm:w-auto"
              >
                <DollarSign className="w-4 h-4" />
                <span>Set Budget to Minimum (~{feasibilityResult.minimumRequiredBudget} {currency}) & Re-Check</span>
              </button>
            )}

            {feasibilityResult.canMakeTrip && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onSelectDestination({
                      destination: feasibilityResult.destination || directDestination,
                      origin: currentLocation,
                      durationDays: Number(durationDays),
                      budget: Number(budget),
                      currency,
                      travelStyle,
                      interests: selectedInterests,
                      travelGroup: `${travelersCount} Travelers`,
                      monthOrDates: effectiveTravelTime
                    })
                  }
                  disabled={isLoadingTrip}
                  className="btn-secondary text-xs py-2.5 px-5 w-full sm:w-auto"
                >
                  {isLoadingTrip ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generating Itinerary...</span>
                    </>
                  ) : (
                    <>
                      <Calendar className="w-4 h-4 text-[#C1121F]" />
                      <span>Generate Itinerary Only</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onGenerateFullTrip({
                      destination: feasibilityResult.destination || directDestination,
                      origin: currentLocation,
                      durationDays: Number(durationDays),
                      budget: Number(budget),
                      currency,
                      travelStyle,
                      interests: selectedInterests,
                      travelGroup: `${travelersCount} Travelers`,
                      monthOrDates: effectiveTravelTime
                    })
                  }
                  disabled={isLoadingTrip}
                  className="btn-primary text-xs py-2.5 px-6 shadow-md w-full sm:w-auto"
                >
                  {isLoadingTrip ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Compiling Full Trip...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-pink-200" />
                      <span>Build Full Trip (All 5 Agents)</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Alternative Natural Language AI Assistant Section */}
      {isCustomModeOpen && (
        <div className="glass-panel p-5 sm:p-8 border-[#C1121F]/30 bg-gradient-to-br from-white/95 via-pink-50/80 to-rose-50/60 shadow-xl space-y-5 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#C1121F]/15 pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C1121F]/10 text-[#C1121F] text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-[#C1121F]" />
                Natural Language Interactive Scout (Hindi / Hinglish / English)
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#1A1816]">
                Didn't like the standard options? Tell us your exact vibe & specifications
              </h2>
              <p className="text-xs sm:text-sm text-[#1A1816]/70 font-medium">
                आप अपनी किसी भी भाषा (Hindi, Hinglish, English) में खुलकर बता सकते हैं। अगर कोई चीज़ स्पष्ट नहीं होगी, तो AI आपसे खुद सवाल पूछकर सबसे बेहतरीन जगह ढूंढेगा!
              </p>
            </div>

            {customResult && (
              <button
                type="button"
                onClick={handleResetCustom}
                className="text-xs text-[#1A1816]/70 hover:text-[#C1121F] flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C1121F]/20 hover:bg-[#C1121F]/10/50 transition-colors font-semibold self-start sm:self-auto cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Start Fresh</span>
              </button>
            )}
          </div>

          {/* User Natural Language Input Form */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-[#1A1816]/85 uppercase tracking-wider block">
              Describe what you want (अपनी पसंद बताएं):
            </label>
            <div className="relative">
              <textarea
                rows={3}
                value={customUserQuery}
                onChange={(e) => setCustomUserQuery(e.target.value)}
                placeholder="e.g. Mujhe Himachal ya Uttarakhand me aisi shant jagah chahiye jahan snowfall ho, par Manali jaisi bheed na ho. Cozy cafes ho aur budget 25,000 ho 2 logon ke liye..."
                className="w-full p-4 rounded-2xl bg-white/90 border border-[#C1121F]/20 text-sm focus:border-[#C1121F] focus:ring-2 focus:ring-pink-300 font-medium leading-relaxed resize-none shadow-inner"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap gap-1.5 text-[11px] text-[#1A1816]/60 font-medium">
                <span className="font-bold text-[#C1121F]">Quick prompts:</span>
                <button
                  type="button"
                  onClick={() =>
                    setCustomUserQuery(
                      'Peaceful snow destination in mountains with cozy cafes, offbeat and not crowded'
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#FAF2E3] hover:bg-pink-200 text-[#780000] transition-colors cursor-pointer"
                >
                  🏔️ Snow & Cozy Cafes
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCustomUserQuery(
                      'Quiet beach with sunset views, relaxed shacks, fresh seafood, and romantic vibe'
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#FAF2E3] hover:bg-pink-200 text-[#780000] transition-colors cursor-pointer"
                >
                  🏖️ Quiet Sunset Beach
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCustomUserQuery(
                      'Heritage cultural trip with majestic palaces, local folklore, and street food'
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-[#FAF2E3] hover:bg-pink-200 text-[#780000] transition-colors cursor-pointer"
                >
                  🏰 Palaces & Culture
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleCustomRefine()}
                disabled={customLoading || !customUserQuery.trim()}
                className="btn-primary text-xs py-2.5 px-6 shadow-md cursor-pointer flex items-center gap-2"
              >
                {customLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>AgentScout Thinking...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Find Tailored Places (खोजें)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Custom Error Banner */}
          {customError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <span>⚠️</span>
              <span>{customError}</span>
            </div>
          )}

          {/* AI Response Display */}
          {customResult && (
            <div className="space-y-4 pt-2">
              {/* Warm AI Message Bubble */}
              <div className="p-4 rounded-2xl bg-white/95 border border-[#C1121F]/20 shadow-sm flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#C1121F]/10 border border-[#C1121F]/30 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#C1121F]" />
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[#C1121F] uppercase tracking-wider">
                    AgentScout Response
                  </div>
                  <p className="text-sm text-[#1A1816] font-medium leading-relaxed whitespace-pre-line">
                    {customResult.aiMessage}
                  </p>
                </div>
              </div>

              {/* Extracted Specifications Summary */}
              {customResult.extractedSpecs && (
                <div className="p-3.5 rounded-2xl bg-[#FAF2E3]/80 border border-[#C1121F]/20">
                  <span className="text-[11px] font-bold text-[#1A1816]/70 uppercase tracking-wider block mb-2">
                    🎯 What AI understood from your prompt:
                  </span>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {customResult.extractedSpecs.vibe && (
                      <span className="px-3 py-1 rounded-full bg-white border border-[#C1121F]/20 text-[#780000] font-semibold shadow-2xs">
                        ✨ Vibe: {customResult.extractedSpecs.vibe}
                      </span>
                    )}
                    {customResult.extractedSpecs.scenery && (
                      <span className="px-3 py-1 rounded-full bg-white border border-[#C1121F]/20 text-[#780000] font-semibold shadow-2xs">
                        🌄 Scenery: {customResult.extractedSpecs.scenery}
                      </span>
                    )}
                    {customResult.extractedSpecs.budgetNotes && (
                      <span className="px-3 py-1 rounded-full bg-white border border-[#C1121F]/20 text-emerald-800 font-semibold shadow-2xs">
                        💰 Budget: {customResult.extractedSpecs.budgetNotes}
                      </span>
                    )}
                    {customResult.extractedSpecs.activities &&
                      Array.isArray(customResult.extractedSpecs.activities) &&
                      customResult.extractedSpecs.activities.map((act, i) => (
                        <span
                          key={i}
                          className="px-3 py-1 rounded-full bg-white border border-[#C1121F]/20 text-[#1A1816]/85 font-semibold shadow-2xs"
                        >
                          • {act}
                        </span>
                      ))}
                  </div>
                </div>
              )}

              {/* Clarification Questions (if AI needs more specifics) */}
              {customResult.needsClarification && customResult.questions && customResult.questions.length > 0 && (
                <form
                  onSubmit={handleSubmitClarifications}
                  className="p-5 rounded-2xl bg-gradient-to-br from-pink-100/70 to-rose-100/50 border border-[#C1121F]/30 space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-[#C1121F]" />
                    <h3 className="text-sm font-bold text-[#1A1816]">
                      Please clarify a few quick details so we can suggest exact matches:
                    </h3>
                  </div>

                  <div className="space-y-4">
                    {customResult.questions.map((q) => (
                      <div key={q.id} className="space-y-2">
                        <label className="text-xs font-bold text-[#1A1816] block">
                          {q.question}
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {q.options &&
                            q.options.map((opt, idx) => {
                              const isSelected = clarificationAnswers[q.id] === opt;
                              return (
                                <button
                                  type="button"
                                  key={idx}
                                  onClick={() => handleSelectOption(q.id, opt)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                                    isSelected
                                      ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                                      : 'bg-white hover:bg-[#FAF2E3] text-[#1A1816]/85 border-[#C1121F]/20'
                                  }`}
                                >
                                  {isSelected && <span className="mr-1">✓</span>}
                                  {opt}
                                </button>
                              );
                            })}
                        </div>
                        {/* Freeform answer input for flexibility */}
                        <input
                          type="text"
                          placeholder="Or type your specific answer..."
                          value={clarificationAnswers[q.id] || ''}
                          onChange={(e) => handleSelectOption(q.id, e.target.value)}
                          className="w-full text-xs p-2 rounded-xl bg-white border border-[#C1121F]/20 font-medium"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={customLoading}
                      className="btn-primary text-xs py-2 px-6 shadow-md flex items-center gap-2"
                    >
                      {customLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Generating Tailored Destinations...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Submit & Get Matches (जगहें देखें)</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Custom Destinations Cards */}
              {customResult.destinations && customResult.destinations.length > 0 && (
                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base sm:text-lg font-bold text-[#1A1816] flex items-center gap-2">
                      <span>✨ Personalized Matches Based on Your Words</span>
                      <span className="badge badge-pink">{customResult.destinations.length} Places Found</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
                    {customResult.destinations.map((dest, idx) => (
                      <div
                        key={dest.id || idx}
                        className="glass-panel p-5 flex flex-col justify-between hover:border-[#C1121F]/50 hover:shadow-lg transition-all bg-white/90"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="badge badge-emerald flex items-center gap-1 font-bold">
                              <TrendingUp className="w-3 h-3" /> {dest.matchScore || 96}% Tailored Fit
                            </span>
                            <span className="badge badge-sky">
                              {dest.category || 'Special Pick'}
                            </span>
                          </div>

                          <div className="flex items-start gap-3 mb-2">
                            <span className="text-3xl">{dest.heroEmoji || '🏔️'}</span>
                            <div>
                              <h4 className="text-lg font-bold text-[#1A1816] hover:text-[#C1121F] transition-colors">
                                {dest.name}
                              </h4>
                              <p className="text-xs font-bold text-[#C1121F] uppercase tracking-wider">
                                {dest.country}
                              </p>
                            </div>
                          </div>

                          <p className="text-xs text-[#780000] italic mb-3 font-medium">
                            "{dest.tagline}"
                          </p>

                          <div className="grid grid-cols-2 gap-2 mb-3 p-2.5 rounded-xl bg-[#FAF2E3]/70 border border-[#C1121F]/15 text-xs">
                            <div>
                              <span className="text-[#1A1816]/60 block text-[10px] uppercase font-bold">Est. Budget</span>
                              <span className="font-extrabold text-emerald-700 block">
                                ~{dest.estimatedBudget?.amount || budget} {dest.estimatedBudget?.currency || currency}
                              </span>
                              {getInrConversionLabel(dest.estimatedBudget?.amount || budget, dest.estimatedBudget?.currency || currency, usdToInr) && (
                                <span className="text-[10px] font-bold text-[#C1121F] block">
                                  {getInrConversionLabel(dest.estimatedBudget?.amount || budget, dest.estimatedBudget?.currency || currency, usdToInr)}
                                </span>
                              )}
                            </div>
                            <div>
                              <span className="text-[#1A1816]/60 block text-[10px] uppercase font-bold">Transit</span>
                              <span className="font-semibold text-[#C1121F] break-words block">
                                {dest.flightOrTransitEstimate || 'Convenient route'}
                              </span>
                            </div>
                          </div>

                          <div className="text-xs text-[#1A1816]/70 mb-3 leading-relaxed">
                            <strong className="text-[#1A1816] block mb-0.5">Why it matches your request:</strong>
                            {dest.whyMatch}
                          </div>

                          {dest.topHighlights && dest.topHighlights.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-4">
                              {dest.topHighlights.map((h, i) => (
                                <span
                                  key={i}
                                  className="text-[10px] px-2 py-0.5 rounded-md bg-white border border-[#C1121F]/20 text-[#1A1816]/85 font-semibold"
                                >
                                  • {h}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="pt-3 border-t border-[#1A1816]/10 flex flex-col sm:flex-row gap-2">
                          <button
                            onClick={() =>
                              onGenerateFullTrip({
                                destination: `${dest.name}, ${dest.country}`,
                                origin: currentLocation,
                                durationDays,
                                budget: dest.estimatedBudget?.amount || budget,
                                currency,
                                travelStyle,
                                interests: selectedInterests,
                                travelGroup: `${travelersCount} Travelers`,
                                monthOrDates: seasonOrMonth
                              })
                            }
                            disabled={isLoadingTrip}
                            className="btn-primary flex-1 text-xs py-2 shadow-sm"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-pink-200" />
                            <span>Build Full Trip (All Agents)</span>
                          </button>

                          <button
                            onClick={() =>
                              onSelectDestination({
                                destination: `${dest.name}, ${dest.country}`,
                                origin: currentLocation,
                                durationDays,
                                budget: dest.estimatedBudget?.amount || budget,
                                currency,
                                travelStyle,
                                interests: selectedInterests,
                                travelGroup: `${travelersCount} Travelers`
                              })
                            }
                            className="btn-secondary text-xs py-2"
                          >
                            <span>View Itinerary</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-sm flex items-center gap-3 shadow-sm">
          <span className="text-lg">⚠️</span>
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Loading State Animation */}
      {loading && (
        <div className="glass-panel p-8 sm:p-12 text-center space-y-4 border-[#C1121F]/30/80 bg-white/85">
          <div className="w-16 h-16 rounded-full bg-[#C1121F]/10 border border-[#C1121F]/30 flex items-center justify-center mx-auto animate-pulse">
            <Compass className="w-8 h-8 text-[#C1121F] animate-spin" />
          </div>
          <h3 className="text-xl font-bold text-[#1A1816]">AgentScout is analyzing options...</h3>
          <p className="text-sm text-[#1A1816]/70 max-w-md mx-auto font-medium">
            Evaluating transit corridors from {currentLocation}, checking current seasonality for {travelersCount} traveler(s),
            and filtering {tripScope === 'domestic' ? 'domestic destinations' : tripScope === 'international' ? 'international destinations' : 'global destinations'} within {budget} {currency}.
          </p>
        </div>
      )}

      {/* Standard Results Section */}
      {destinations.length > 0 && !loading && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#1A1816] flex items-center gap-2">
                <span>Top Recommended Destinations</span>
                <span className="badge badge-pink">{destinations.length} Curated Matches</span>
              </h2>
              <p className="text-sm text-[#1A1816]/60 font-medium">
                Origin: <strong className="text-[#1A1816]">{currentLocation}</strong> • Duration: <strong className="text-[#1A1816]">{durationDays} Days</strong> • Scope: <strong className="text-[#1A1816] uppercase">{tripScope}</strong> • Travelers: <strong className="text-[#1A1816]">{travelersCount}</strong>
              </p>
            </div>

            {/* Prompt to try custom refinement if they don't like options */}
            {!isCustomModeOpen && (
              <button
                type="button"
                onClick={() => {
                  setIsCustomModeOpen(true);
                  window.scrollTo({ top: 400, behavior: 'smooth' });
                }}
                className="text-xs px-3.5 py-2 rounded-xl bg-[#C1121F]/10/90 hover:bg-pink-200 text-[#780000] font-bold border border-[#C1121F]/30 transition-all cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#C1121F]" />
                <span>Don't like these? Tell AI in your words</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
            {destinations.map((dest, idx) => (
              <div
                key={dest.id || idx}
                className="glass-panel p-5 sm:p-7 flex flex-col justify-between hover:border-[#C1121F]/50 hover:shadow-xl transition-all duration-300 group bg-white/80"
              >
                <div>
                  {/* Top Bar: Match Score & Category */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="badge badge-emerald flex items-center gap-1 font-bold">
                      <TrendingUp className="w-3 h-3" /> {dest.matchScore || 95}% Match
                    </span>
                    <span className="badge badge-sky">
                      {dest.category || 'Curated'}
                    </span>
                  </div>

                  {/* Title & Tagline */}
                  <div className="flex items-start gap-3 mb-3">
                    <span className="text-3xl sm:text-4xl">{dest.heroEmoji || '✈️'}</span>
                    <div>
                      <h3 className="text-xl sm:text-2xl font-bold text-[#1A1816] group-hover:text-[#C1121F] transition-colors">
                        {dest.name}
                      </h3>
                      <p className="text-xs font-bold text-[#C1121F] uppercase tracking-wider">
                        {dest.country}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-[#780000]/90 italic mb-4 font-medium">
                    "{dest.tagline}"
                  </p>

                  {/* Quick Stat Badges */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4 p-3 rounded-2xl bg-[#FAF2E3]/70 border border-[#C1121F]/15 text-xs">
                    <div>
                      <span className="text-[#1A1816]/60 block text-[10px] uppercase font-bold">Est. Budget</span>
                      <span className="font-extrabold text-emerald-700 block">
                        ~{dest.estimatedBudget?.amount || budget} {dest.estimatedBudget?.currency || currency}
                      </span>
                      {getInrConversionLabel(dest.estimatedBudget?.amount || budget, dest.estimatedBudget?.currency || currency, usdToInr) && (
                        <span className="text-[10px] font-bold text-[#C1121F] block">
                          {getInrConversionLabel(dest.estimatedBudget?.amount || budget, dest.estimatedBudget?.currency || currency, usdToInr)}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-[#1A1816]/60 block text-[10px] uppercase font-bold">Best Timing</span>
                      <span className="font-semibold text-[#1A1816] break-words block">
                        {dest.bestTimeToVisit || 'Spring / Autumn'}
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <span className="text-[#1A1816]/60 block text-[10px] uppercase font-bold">Transit Est.</span>
                      <span className="font-semibold text-[#C1121F] break-words block">
                        {dest.flightOrTransitEstimate || 'Direct Transit'}
                      </span>
                    </div>
                  </div>

                  {/* Why Match */}
                  <div className="mb-4 text-xs text-[#1A1816]/70 leading-relaxed font-medium">
                    <strong className="text-[#1A1816] block mb-1">Why AgentScout picked this:</strong>
                    {dest.whyMatch}
                  </div>

                  {/* Highlights */}
                  {dest.topHighlights && dest.topHighlights.length > 0 && (
                    <div className="mb-4">
                      <span className="text-[11px] font-bold text-[#1A1816]/60 uppercase tracking-wider block mb-2">
                        Top Highlights:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {dest.topHighlights.map((h, i) => (
                          <span
                            key={i}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-[#C1121F]/20 text-[#1A1816]/85 font-semibold shadow-2xs"
                          >
                            • {h}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Weather Snippet */}
                  {dest.weatherSummary && (
                    <div className="flex items-center gap-2 text-xs text-[#1A1816]/60 font-medium mb-5">
                      <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>{dest.weatherSummary}</span>
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="pt-4 border-t border-[#1A1816]/10 flex flex-col sm:flex-row gap-2.5">
                  <button
                    onClick={() =>
                      onGenerateFullTrip({
                        destination: `${dest.name}, ${dest.country}`,
                        origin: currentLocation,
                        durationDays,
                        budget: dest.estimatedBudget?.amount || budget,
                        currency,
                        travelStyle,
                        interests: selectedInterests,
                        travelGroup: `${travelersCount} Travelers`,
                        monthOrDates: effectiveTravelTime
                      })
                    }
                    disabled={isLoadingTrip}
                    className="btn-primary flex-1 text-xs py-2.5 shadow-md"
                  >
                    {isLoadingTrip ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Compiling Master Trip...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-pink-200" />
                        <span>Build Full Trip (All Agents)</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() =>
                      onSelectDestination({
                        destination: `${dest.name}, ${dest.country}`,
                        origin: currentLocation,
                        durationDays,
                        budget: dest.estimatedBudget?.amount || budget,
                        currency,
                        travelStyle,
                        interests: selectedInterests,
                        travelGroup: `${travelersCount} Travelers`,
                        monthOrDates: effectiveTravelTime
                      })
                    }
                    className="btn-secondary text-xs py-2.5"
                  >
                    <span>View Itinerary Only</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}