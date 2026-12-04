import React, { useState, useEffect, useMemo } from 'react';
import {
  PieChart,
  TrendingDown,
  Sparkles,
  CheckCircle,
  Lightbulb,
  TrendingUp,
  Sliders,
  Loader2,
  RefreshCw,
  AlertTriangle,
  XCircle,
  Utensils,
  Car,
  Compass,
  Hotel,
  Star,
  ListChecks
} from 'lucide-react';
import { api } from '../../services/aiApi';
import { DEFAULT_USD_TO_INR, getInrConversionLabel } from '../../utils/currency';

function extractItineraryLineItems(currentTrip) {
  const days = currentTrip?.itinerary?.options?.[0]?.days || currentTrip?.itinerary?.days || [];
  const items = [];
  let foodTotal = 0;
  let activitiesTotal = 0;
  let localTransitTotal = 0;

  days.forEach((day, dIdx) => {
    const dayNum = day.dayNumber || dIdx + 1;
    (day.slots || []).forEach((slot, sIdx) => {
      const periodLower = (slot.period || '').toLowerCase();
      const isMeal =
        periodLower.includes('breakfast') ||
        periodLower.includes('lunch') ||
        periodLower.includes('dinner') ||
        periodLower.includes('snack');
      const plannedCost = Number(slot.estimatedCost) || 0;

      if (isMeal) {
        let minCost = Math.round(plannedCost * 0.6);
        let tip = 'Switch to local street stalls or fixed thali options';
        const saving = Math.max(0, plannedCost - minCost);
        foodTotal += plannedCost;
        items.push({
          id: `day-${dayNum}-slot-${sIdx}`,
          dayNumber: dayNum,
          timeRange: slot.timeRange || slot.period,
          title: slot.activity,
          category: 'Food',
          plannedCost,
          minCost,
          potentialSaving: saving,
          savingTip: saving > 0 ? tip : 'Already at optimal local food price'
        });
      } else {
        const minCost = plannedCost > 0 ? Math.round(plannedCost * 0.7) : 0;
        const saving = Math.max(0, plannedCost - minCost);
        activitiesTotal += plannedCost;
        items.push({
          id: `day-${dayNum}-slot-${sIdx}`,
          dayNumber: dayNum,
          timeRange: slot.timeRange || slot.period,
          title: slot.activity,
          category: 'Activity',
          plannedCost,
          minCost,
          potentialSaving: saving,
          savingTip:
            plannedCost === 0
              ? 'Free landmark / spiritual visit'
              : slot.insiderTip || 'Use combo/online booking to save on entry'
        });
      }

      if (slot.transportToNext && Number(slot.transportToNext.estimatedFare) > 0) {
        const fare = Number(slot.transportToNext.estimatedFare) || 0;
        const minFare = Math.max(0, Math.round(fare * 0.55));
        const saving = Math.max(0, fare - minFare);
        localTransitTotal += fare;
        items.push({
          id: `day-${dayNum}-transit-${sIdx}`,
          dayNumber: dayNum,
          timeRange: `After ${slot.period}`,
          title: `${slot.transportToNext.mode || 'Local Transit'}: ${slot.transportToNext.route || 'Next stop'}`,
          category: 'Local Travel',
          plannedCost: fare,
          minCost: minFare,
          potentialSaving: saving,
          savingTip: 'Shared e-rickshaw / metro pass or walking short cluster distance'
        });
      }
    });
  });

  return {
    items,
    totals: {
      foodTotal,
      activitiesTotal,
      localTransitTotal,
      itineraryGrandTotal: foodTotal + activitiesTotal + localTransitTotal
    }
  };
}

export default function BudgetOptimizer({
  currentTrip,
  currency,
  usdToInr = DEFAULT_USD_TO_INR,
  onTripUpdated,
  readOnly = false
}) {
  const budgetPlan = currentTrip?.budgetPlan;
  const userGivenBudget = Number(currentTrip?.budget) || Number(budgetPlan?.targetBudget) || 1400;
  const destination = currentTrip?.destination || 'Your Destination';
  const durationDays = Number(currentTrip?.durationDays) || 4;
  const nights = Math.max(1, durationDays - 1);

  const [appliedHacks, setAppliedHacks] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [itemFilter, setItemFilter] = useState('All');

  // Extract real line-by-line items from itinerary
  const itineraryAnalysis = useMemo(() => extractItineraryLineItems(currentTrip), [currentTrip]);

  // Build normalized categories with strict bounds: minPossible <= recommended <= planned
  const normalizedCategories = useMemo(() => {
    const raw = budgetPlan?.costBreakdown;
    const itTotals = itineraryAnalysis.totals;
    const fallbackBase = budgetPlan?.estimatedBaselineTotal || userGivenBudget || 1400;

    const defaults = {
      accommodation: {
        name: `Stays & Hotels (${nights} nights)`,
        baseline: currentTrip?.hotelBooking?.totalAmount || Math.round(fallbackBase * 0.35),
        minPossible: Math.round(fallbackBase * 0.2),
        optimized: Math.round(fallbackBase * 0.26),
        minReason: `Minimum basic clean room floor for ${nights} nights`,
        recommendedReason: 'Central 3-star / homestay cuts daily commute costs',
        details: currentTrip?.hotelBooking?.hotel?.hotelName || `Stay in ${destination}`
      },
      transportation: {
        name: `Intercity Travel (${currentTrip?.origin || 'Origin'} ↔ ${destination})`,
        baseline: Math.round(fallbackBase * 0.25),
        minPossible: Math.round(fallbackBase * 0.15),
        optimized: Math.round(fallbackBase * 0.19),
        minReason: 'Cheapest available train/bus fare — no lower transport exists',
        recommendedReason: 'Best balance of travel time & seat comfort',
        details: 'Round-trip origin to destination'
      },
      foodAndDining: {
        name: `Food & Native Cuisines (${durationDays} days)`,
        baseline: itTotals.foodTotal > 0 ? itTotals.foodTotal : Math.round(fallbackBase * 0.2),
        minPossible:
          itTotals.foodTotal > 0
            ? Math.round(itTotals.foodTotal * 0.6)
            : Math.round(fallbackBase * 0.12),
        optimized:
          itTotals.foodTotal > 0
            ? Math.round(itTotals.foodTotal * 0.78)
            : Math.round(fallbackBase * 0.16),
        minReason: 'Minimum 3 simple hygienic local meals/day floor',
        recommendedReason: 'Mix of iconic street breakfast + native lunch + dinner',
        details: `${itineraryAnalysis.items.filter((i) => i.category === 'Food').length} meal stops from itinerary`
      },
      activitiesAndTours: {
        name: 'Sightseeing, Entry Tickets & Shows',
        baseline: itTotals.activitiesTotal > 0 ? itTotals.activitiesTotal : Math.round(fallbackBase * 0.1),
        minPossible:
          itTotals.activitiesTotal > 0
            ? Math.round(itTotals.activitiesTotal * 0.65)
            : Math.round(fallbackBase * 0.05),
        optimized:
          itTotals.activitiesTotal > 0
            ? Math.round(itTotals.activitiesTotal * 0.8)
            : Math.round(fallbackBase * 0.08),
        minReason: 'Core monument/show entry tickets only',
        recommendedReason: 'Must-see paid landmarks + free viewpoints',
        details: `${itineraryAnalysis.items.filter((i) => i.category === 'Activity').length} itinerary stops`
      },
      localTransit: {
        name: 'Local Transport (Autos, Metro, Cabs)',
        baseline: itTotals.localTransitTotal > 0 ? itTotals.localTransitTotal : Math.round(fallbackBase * 0.06),
        minPossible:
          itTotals.localTransitTotal > 0
            ? Math.round(itTotals.localTransitTotal * 0.5)
            : Math.round(fallbackBase * 0.03),
        optimized:
          itTotals.localTransitTotal > 0
            ? Math.round(itTotals.localTransitTotal * 0.7)
            : Math.round(fallbackBase * 0.045),
        minReason: 'Shared autos / metro / walking short clustered paths',
        recommendedReason: 'Day passes + shared transit between clusters',
        details: 'Clustered point-to-point routes'
      },
      bufferAndMisc: {
        name: 'Emergency Buffer & Misc',
        baseline: Math.round(fallbackBase * 0.04),
        minPossible: Math.round(fallbackBase * 0.02),
        optimized: Math.round(fallbackBase * 0.03),
        minReason: 'Water, footwear lockers & basic emergency reserve',
        recommendedReason: 'Recommended safety margin',
        details: 'Contingency reserve'
      }
    };

    const source = raw || defaults;
    const result = {};

    Object.entries(source).forEach(([key, cat]) => {
      const planned = Math.max(0, Math.round(Number(cat.baseline) || 0));
      const minVal = Math.max(0, Math.min(planned, Math.round(Number(cat.minPossible) ?? Math.round(planned * 0.6))));
      const recVal = Math.max(
        minVal,
        Math.min(planned, Math.round(Number(cat.optimized) ?? Math.round((minVal + planned) / 2)))
      );

      result[key] = {
        ...cat,
        baseline: planned,
        minPossible: minVal,
        optimized: recVal,
        minReason: cat.minReason || 'Lowest realistic floor for this category',
        recommendedReason: cat.recommendedReason || 'Best comfort-to-cost balance'
      };
    });

    return result;
  }, [budgetPlan, itineraryAnalysis, currentTrip, userGivenBudget, destination, durationDays, nights]);

  // Interactive per-category user selection state (defaults to Best Recommended)
  const [selectedBudgets, setSelectedBudgets] = useState({});

  useEffect(() => {
    const initial = {};
    Object.entries(normalizedCategories).forEach(([key, cat]) => {
      initial[key] = cat.optimized;
    });
    setSelectedBudgets(initial);
  }, [normalizedCategories]);

  // Aggregate Totals
  const plannedTotal = Object.values(normalizedCategories).reduce((s, c) => s + c.baseline, 0);
  const minimumPossibleTotal = Object.values(normalizedCategories).reduce((s, c) => s + c.minPossible, 0);
  const recommendedTotal = Object.values(normalizedCategories).reduce((s, c) => s + c.optimized, 0);

  const selectedRawTotal = Object.entries(normalizedCategories).reduce(
    (s, [key, cat]) => s + (selectedBudgets[key] ?? cat.optimized),
    0
  );

  const optimizationHacks = budgetPlan?.optimizationHacks || [
    {
      id: 'opt-stay',
      category: 'Lodging',
      action: 'Stay near Day 1-2 itinerary cluster instead of premium tourist hub',
      savingsAmount: Math.round(plannedTotal * 0.08),
      impact: 'Lower nightly tariff + saves daily cab fare',
      difficulty: 'Easy'
    },
    {
      id: 'opt-food',
      category: 'Food',
      action: 'Pick signature street breakfast & thali lunch options from the menu selector',
      savingsAmount: Math.round(plannedTotal * 0.05),
      impact: 'Authentic local taste at half the tourist restaurant cost',
      difficulty: 'Delightful'
    },
    {
      id: 'opt-transit',
      category: 'Transit',
      action: 'Use shared autos, metro passes & walk between adjacent sights',
      savingsAmount: Math.round(plannedTotal * 0.04),
      impact: 'Cuts local transport cost significantly',
      difficulty: 'Instant'
    }
  ];

  const totalHacksSavings = Object.entries(appliedHacks).reduce((sum, [hackId, applied]) => {
    if (!applied) return sum;
    const hack = optimizationHacks.find((h) => h.id === hackId);
    return sum + (hack ? Number(hack.savingsAmount) || 0 : 0);
  }, 0);

  const finalSelectedTotal = Math.max(minimumPossibleTotal, selectedRawTotal - totalHacksSavings);
  const totalSavingsFromPlan = Math.max(0, plannedTotal - finalSelectedTotal);

  // Starting Feasibility Check against User's Given Budget
  const backendFeasibility = budgetPlan?.tripFeasibility;
  const feasibilityStatus =
    userGivenBudget < minimumPossibleTotal
      ? 'impossible'
      : finalSelectedTotal > userGivenBudget
      ? 'needs_trim'
      : userGivenBudget < recommendedTotal
      ? 'tight'
      : 'feasible';

  const handleCategoryChange = (key, rawVal) => {
    const cat = normalizedCategories[key];
    if (!cat) return;
    const clamped = Math.max(cat.minPossible, Math.min(cat.baseline, Number(rawVal) || cat.minPossible));
    setSelectedBudgets((prev) => ({ ...prev, [key]: clamped }));
  };

  const applyPresetAll = (mode) => {
    const updated = {};
    Object.entries(normalizedCategories).forEach(([key, cat]) => {
      if (mode === 'min') updated[key] = cat.minPossible;
      else if (mode === 'recommended') updated[key] = cat.optimized;
      else updated[key] = cat.baseline;
    });
    setSelectedBudgets(updated);
  };

  const toggleHack = (hackId) => {
    setAppliedHacks((prev) => ({
      ...prev,
      [hackId]: !prev[hackId]
    }));
  };

  const handleRunOptimizer = async () => {
    if (readOnly) return;
    if (!currentTrip?.destination) {
      alert('Please select or specify a trip destination first!');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const travelersNum =
        parseInt(String(currentTrip.travelGroup || '').match(/\d+/)?.[0], 10) ||
        (String(currentTrip.travelGroup || '').toLowerCase().includes('couple') ? 2 : 1);

      const res = await api.optimizeBudget({
        destination: currentTrip.destination,
        origin: currentTrip.origin || 'Home',
        durationDays,
        travelersCount: travelersNum,
        travelStyle: currentTrip.travelStyle || 'Balanced Comfort',
        targetBudget: userGivenBudget,
        currency,
        itinerarySummary: {
          ...itineraryAnalysis.totals,
          itemCount: itineraryAnalysis.items.length,
          hotelTotal: currentTrip?.hotelBooking?.totalAmount || null
        }
      });

      if (res.data) {
        if (onTripUpdated) {
          onTripUpdated({
            ...currentTrip,
            budgetPlan: res.data
          });
        }
      }
    } catch (err) {
      console.error('Optimizer error:', err);
      setError(err.message || 'Failed to optimize budget.');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = itineraryAnalysis.items.filter((it) =>
    itemFilter === 'All' ? true : it.category === itemFilter
  );

  const renderInrNote = (amt) => {
    const label = getInrConversionLabel(amt, currency, usdToInr);
    return label ? <span className="text-[10px] font-bold text-[#C1121F] block">{label}</span> : null;
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="glass-panel p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#C1121F]/20 bg-gradient-to-br from-[#FFFFFF] via-[#FAF2E3]/90 to-[#FDF0D5]/80 shadow-lg">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-2 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            {readOnly ? 'AgentFinancier • Shared AI Budget Estimate' : 'AgentFinancier • Interactive Budget & Itemized Cost Optimizer'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1816] tracking-tight">
            {readOnly ? 'Trip Budget Estimate' : 'Budget Breakdown & Interactive Optimizer'}
          </h1>
          <p className="text-sm text-[#1A1816]/70 font-medium max-w-2xl">
            {readOnly
              ? `The host-generated itemized estimate for ${destination} (${durationDays} days).`
              : `Complete itemized expense breakdown for ${destination} (${durationDays} days). Tune every category between its Minimum Floor and Planned Cost, or pick our Best Recommended plan!`}
          </p>
        </div>

        {!readOnly && <button
          onClick={handleRunOptimizer}
          disabled={loading || !currentTrip?.destination}
          className="btn-primary text-xs py-2.5 px-4 shadow-md self-start sm:self-auto cursor-pointer shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyzing Itinerary Costs...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              <span>Run AI Budget Optimizer</span>
            </>
          )}
        </button>}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-sm shadow-xs font-semibold">
          ⚠️ {error}
        </div>
      )}

      {/* STARTING BUDGET FEASIBILITY VERDICT (Checks immediately whether user's budget works for N days) */}
      <div
        className={`glass-panel p-5 sm:p-6 border-2 shadow-md space-y-2 ${
          feasibilityStatus === 'impossible'
            ? 'border-rose-400 bg-rose-50/90 text-rose-950'
            : feasibilityStatus === 'needs_trim' || feasibilityStatus === 'tight'
            ? 'border-amber-400 bg-amber-50/90 text-amber-950'
            : 'border-emerald-400 bg-emerald-50/85 text-emerald-950'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            {feasibilityStatus === 'impossible' ? (
              <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            ) : feasibilityStatus === 'needs_trim' || feasibilityStatus === 'tight' ? (
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            )}

            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-extrabold">
                {readOnly
                  ? `AI budget estimate for ${userGivenBudget} ${currency}`
                  : feasibilityStatus === 'impossible'
                  ? `Not Possible in Your Given Budget (${userGivenBudget} ${currency} for ${durationDays} Days)`
                  : feasibilityStatus === 'needs_trim'
                  ? `Currently Over Budget by ${finalSelectedTotal - userGivenBudget} ${currency} — Lower Sliders or Use Best Recommended!`
                  : feasibilityStatus === 'tight'
                  ? `Tight Budget (${userGivenBudget} ${currency}) — Achievable by Using Minimum/Recommended Cuts`
                  : `Great! Trip is Possible in Your Given Budget (${userGivenBudget} ${currency})`}
              </h2>
              <p className="text-xs sm:text-sm font-medium opacity-90">
                {backendFeasibility?.explanation ||
                  (feasibilityStatus === 'impossible'
                    ? `Even at bare minimum unavoidable costs (transport, basic stay & 3 meals), ${durationDays} days in ${destination} require at least ~${minimumPossibleTotal} ${currency}. Please increase budget by ~${minimumPossibleTotal - userGivenBudget} ${currency} or reduce trip days.`
                    : `Minimum unavoidable cost is ~${minimumPossibleTotal} ${currency}, Best Recommended is ~${recommendedTotal} ${currency}, and Full Planned cost is ~${plannedTotal} ${currency}.`)}
              </p>
            </div>
          </div>

          {!readOnly && <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => applyPresetAll('recommended')}
              className="btn-primary text-xs py-2 px-3.5 shadow-sm cursor-pointer"
            >
              <Star className="w-3.5 h-3.5" />
              <span>Apply Best Recommended</span>
            </button>
            <button
              type="button"
              onClick={() => applyPresetAll('min')}
              className="btn-secondary text-xs py-2 px-3.5 cursor-pointer"
            >
              <span>Apply Min Possible</span>
            </button>
          </div>}
        </div>
      </div>

      {/* LIVE KPI DASHBOARD */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 border-[#C1121F]/20 bg-white/85 space-y-1">
          <span className="text-[11px] font-bold text-[#1A1816]/60 uppercase block">Your Given Budget</span>
          <div className="text-2xl font-extrabold text-[#1A1816]">
            {userGivenBudget} {currency}
          </div>
          {renderInrNote(userGivenBudget)}
          <span className="text-[11px] text-[#1A1816]/60 font-medium block">Target ceiling for {durationDays} days</span>
        </div>

        <div className="glass-panel p-5 border-[#C1121F]/20 bg-white/85 space-y-1">
          <span className="text-[11px] font-bold text-[#1A1816]/60 uppercase block">Original Planned Cost</span>
          <div className="text-2xl font-extrabold text-[#1A1816]/85 line-through decoration-rose-400">
            ~{plannedTotal} {currency}
          </div>
          {renderInrNote(plannedTotal)}
          <span className="text-[11px] text-[#1A1816]/60 font-medium block">Before optimization cuts</span>
        </div>

        <div className="glass-panel p-5 border-emerald-400 bg-emerald-50/75 space-y-1">
          <span className="text-[11px] font-bold text-emerald-800 uppercase block">Your Selected Total</span>
          <div className="text-2xl font-extrabold text-emerald-700">
            ~{finalSelectedTotal} {currency}
          </div>
          {renderInrNote(finalSelectedTotal)}
          <span className="text-[11px] text-emerald-700 font-bold block">
            Min Floor: ~{minimumPossibleTotal} {currency}
          </span>
        </div>

        <div className="glass-panel p-5 border-[#C1121F]/30 bg-gradient-to-br from-pink-50 to-rose-50 space-y-1">
          <span className="text-[11px] font-bold text-[#780000] uppercase block">Total Money Saved</span>
          <div className="text-2xl font-extrabold text-[#C1121F]">
            {totalSavingsFromPlan} {currency}
          </div>
          {renderInrNote(totalSavingsFromPlan)}
          <span className="text-[11px] text-[#C1121F] font-semibold block">
            {plannedTotal > 0 ? `${Math.round((totalSavingsFromPlan / plannedTotal) * 100)}% reduction from plan` : 'Live calculation'}
          </span>
        </div>
      </div>

      {/* INTERACTIVE CATEGORY SELECTORS (MIN <-> PLANNED + BEST RECOMMENDED) */}
      <div className="glass-panel p-5 sm:p-7 space-y-5 border-[#C1121F]/20 bg-white/85 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1A1816]/10 pb-4">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#1A1816] flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#C1121F]" />
              <span>{readOnly ? 'Estimated Cost by Category' : 'Customize Each Category (Choose Between Minimum & Planned)'}</span>
            </h3>
            <p className="text-xs text-[#1A1816]/70 font-medium">
              {readOnly
                ? 'Review the planned, minimum, and recommended amounts from the shared AI estimate.'
                : 'Har category mein aap minimum floor aur planned budget ke beech apni pasand ka amount select kar sakte hain — ya "Best Recommended" choose karein.'}
            </p>
          </div>

          {!readOnly && <button
            type="button"
            onClick={() => applyPresetAll('planned')}
            className="text-xs text-[#C1121F] font-bold hover:underline self-start sm:self-auto cursor-pointer"
          >
            Reset All to Planned
          </button>}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {Object.entries(normalizedCategories).map(([key, cat]) => {
            const selectedVal = selectedBudgets[key] ?? cat.optimized;
            const savedHere = Math.max(0, cat.baseline - selectedVal);
            const isRecommended = selectedVal === cat.optimized;
            const isMin = selectedVal === cat.minPossible;

            return (
              <div
                key={key}
                className="p-4 sm:p-5 rounded-2xl bg-[#FAF2E3]/45 border border-[#C1121F]/20 space-y-3 hover:border-[#C1121F]/50 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-sm text-[#1A1816]">{cat.name}</h4>
                    <p className="text-[11px] text-[#1A1816]/60 font-medium">{cat.details}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-lg font-extrabold text-emerald-700">
                      {selectedVal} {currency}
                    </div>
                    {renderInrNote(selectedVal)}
                    {savedHere > 0 && (
                      <span className="inline-block text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full mt-0.5">
                        Save {savedHere} {currency}
                      </span>
                    )}
                  </div>
                </div>

                {/* Range Slider + Direct Number Input */}
                {!readOnly && <div className="space-y-1.5">
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={cat.minPossible}
                      max={Math.max(cat.minPossible, cat.baseline)}
                      step={currency === 'INR' ? 50 : 5}
                      value={selectedVal}
                      onChange={(e) => handleCategoryChange(key, e.target.value)}
                      disabled={cat.baseline <= cat.minPossible}
                      className="flex-1 accent-pink-600 cursor-pointer"
                    />
                    <input
                      type="number"
                      min={cat.minPossible}
                      max={cat.baseline}
                      value={selectedVal}
                      onChange={(e) => handleCategoryChange(key, e.target.value)}
                      className="w-24 text-xs font-bold text-center bg-white border border-[#C1121F]/20 rounded-xl py-1"
                    />
                  </div>

                  <div className="flex justify-between text-[10px] font-bold text-[#1A1816]/60">
                    <span>Min: {cat.minPossible} {currency}</span>
                    <span className="text-[#C1121F]">Best Rec: {cat.optimized} {currency}</span>
                    <span>Planned: {cat.baseline} {currency}</span>
                  </div>
                </div>}

                {/* Quick Pick Buttons (Min / Best Recommended / Planned) */}
                {!readOnly && <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCategoryChange(key, cat.minPossible)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                      isMin
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-[#1A1816]/85 border-[#C1121F]/20 hover:bg-[#FAF2E3]'
                    }`}
                  >
                    Min ({cat.minPossible})
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCategoryChange(key, cat.optimized)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                      isRecommended
                        ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white border-[#C1121F] shadow-xs'
                        : 'bg-[#F5E5C9] text-[#780000] border-[#C1121F]/30 hover:bg-pink-200'
                    }`}
                  >
                    <Star className="w-3 h-3" />
                    <span>Best Recommended ({cat.optimized})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCategoryChange(key, cat.baseline)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer ${
                      selectedVal === cat.baseline && cat.baseline !== cat.optimized
                        ? 'bg-gray-800 text-white border-gray-800'
                        : 'bg-white text-[#1A1816]/85 border-[#C1121F]/20 hover:bg-[#FAF2E3]'
                    }`}
                  >
                    Planned ({cat.baseline})
                  </button>
                </div>}

                {/* Floor & Recommendation Explanations */}
                <div className="text-[11px] space-y-1 bg-white/80 p-2.5 rounded-xl border border-pink-100 text-[#1A1816]/70 font-medium">
                  <div>
                    <strong className="text-[#1A1816]">Min Floor Reason:</strong> {cat.minReason}
                  </div>
                  <div>
                    <strong className="text-[#C1121F]">Why Recommended:</strong> {cat.recommendedReason}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ITEM-BY-ITEM ITINERARY COST & SAVINGS LEDGER */}
      <div className="glass-panel p-5 sm:p-7 space-y-4 border-[#C1121F]/20 bg-white/85 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1A1816]/10 pb-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#1A1816] flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-[#C1121F]" />
              <span>Single-Item Breakdown From Your Itinerary ({itineraryAnalysis.items.length} Items)</span>
            </h3>
            <p className="text-xs text-[#1A1816]/70 font-medium">
              Har ek meal, ghumne ki jagah, aur local transport fare ka alag-alag kharch aur saving tip
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', 'Food', 'Activity', 'Local Travel'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setItemFilter(tab)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  itemFilter === tab
                    ? 'bg-pink-600 text-white shadow-xs'
                    : 'bg-[#FAF2E3] text-[#1A1816]/85 hover:bg-[#C1121F]/10 border border-[#C1121F]/20'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredItems.length > 0 ? (
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-[#FAF2E3]/45 border border-[#C1121F]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#C1121F]/10 text-[#780000] font-bold">
                      Day {item.dayNumber}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#C1121F]/20 text-[#1A1816]/85 font-bold flex items-center gap-1">
                      {item.category === 'Food' && <Utensils className="w-3 h-3 text-rose-500" />}
                      {item.category === 'Activity' && <Compass className="w-3 h-3 text-[#C1121F]" />}
                      {item.category === 'Local Travel' && <Car className="w-3 h-3 text-emerald-600" />}
                      {item.category}
                    </span>
                    <span className="text-[11px] text-[#1A1816]/60 font-medium">{item.timeRange}</span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#1A1816]">{item.title}</div>
                  <div className="text-[11px] text-emerald-800 font-medium">💡 {item.savingTip}</div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between shrink-0 gap-1 border-t sm:border-t-0 border-pink-100 pt-2 sm:pt-0">
                  <div className="text-xs font-extrabold text-[#1A1816]">
                    {item.plannedCost > 0 ? `${item.plannedCost} ${currency}` : 'Free'}
                  </div>
                  {item.potentialSaving > 0 ? (
                    <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                      Min: {item.minCost} {currency} (Save {item.potentialSaving})
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#1A1816]/60 font-semibold">Best possible cost</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-[#1A1816]/60 font-medium">
            Generate or load an itinerary first to see every single meal, transport, and attraction expense itemized here!
          </div>
        )}
      </div>

      {/* SMART OPTIMIZATION HACKS */}
      <div className="glass-panel p-5 sm:p-7 space-y-5 border-[#C1121F]/20 bg-white/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#1A1816]/10 pb-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#1A1816] flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-500" />
              <span>Extra Money-Saving Hacks</span>
            </h3>
            <p className="text-xs text-[#1A1816]/60 font-medium">
              Apply bonus travel hacks on top of your selected category budgets
            </p>
          </div>
          <span className="badge badge-pink text-xs font-bold self-start sm:self-auto">
            {optimizationHacks.length} Actions Available
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {optimizationHacks.map((hack) => {
            const isApplied = !!appliedHacks[hack.id];
            return (
              <div
                key={hack.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-3 ${
                  isApplied
                    ? 'bg-emerald-50/90 border-emerald-300 shadow-sm'
                    : 'bg-white border-[#C1121F]/20 hover:border-[#C1121F]/30 shadow-2xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="badge badge-pink text-[10px]">
                      {hack.category}
                    </span>
                    <span className="text-sm font-extrabold text-emerald-700 flex items-center gap-1">
                      <TrendingDown className="w-4 h-4" /> Save {hack.savingsAmount} {currency}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-[#1A1816] mb-1.5">
                    {hack.action}
                  </h4>
                  <p className="text-xs text-[#1A1816]/70 leading-relaxed font-medium">
                    {hack.impact}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#1A1816]/10 flex items-center justify-between">
                  <span className="text-[11px] text-[#1A1816]/60 font-medium">
                    Effort: <strong className="text-[#1A1816]">{hack.difficulty || 'Easy'}</strong>
                  </span>

                  {!readOnly && <button
                    onClick={() => toggleHack(hack.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isApplied
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-[#C1121F]/10 text-[#780000] hover:bg-pink-200'
                    }`}
                  >
                    {isApplied ? '✓ Applied' : '+ Apply Hack'}
                  </button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* DAILY SPENDING ADVICE */}
      {budgetPlan?.dailySpendingAdvice && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[#FAF2E3]/90 border border-[#C1121F]/20 space-y-1">
            <span className="text-xs font-bold text-[#C1121F] uppercase tracking-wider block">
              🎉 Recommended Splurge Day
            </span>
            <p className="text-xs text-[#1A1816]/85 font-medium">
              {budgetPlan.dailySpendingAdvice.splurgeDayRecommendation}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/90 border border-emerald-200 space-y-1">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block">
              💸 Most Frugal Exploration Day
            </span>
            <p className="text-xs text-[#1A1816]/85 font-medium">
              {budgetPlan.dailySpendingAdvice.frugalDayRecommendation}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
