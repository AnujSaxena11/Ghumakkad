import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  DollarSign,
  Utensils,
  Lightbulb,
  Sparkles,
  Edit3,
  BookmarkPlus,
  Printer,
  ChevronRight,
  SunMedium,
  Sunset,
  Moon,
  Compass,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Coffee,
  Navigation,
  Star,
  Layers,
  Map
} from 'lucide-react';
import { DEFAULT_USD_TO_INR, getInrConversionLabel } from '../../utils/currency';

export default function ItineraryStudio({
  currentTrip,
  currency,
  usdToInr = DEFAULT_USD_TO_INR,
  onSaveTrip,
  onEditInBuilder,
  onOpenPacking,
  onOpenBudget,
  onRegenerate,
  readOnly = false
}) {
  const [itineraryData, setItineraryData] = useState(currentTrip?.itinerary || null);
  const options = itineraryData?.options || [];

  const [selectedOptionId, setSelectedOptionId] = useState(options[0]?.id || 'option-balanced');
  const [activeDayIndex, setActiveDayIndex] = useState(0);

  // Update itinerary and reset active day/option when currentTrip changes
  React.useEffect(() => {
    if (currentTrip?.itinerary) {
      setItineraryData(currentTrip.itinerary);
      setSelectedOptionId(currentTrip.itinerary.options?.[0]?.id || 'option-balanced');
      setActiveDayIndex(0);
    }
  }, [currentTrip]);

  const currentOption = options.find((opt) => opt.id === selectedOptionId) || options[0] || { days: [] };
  const days = currentOption.days || [];
  const activeDay = days[activeDayIndex] || days[0];

  const budgetFeasibility = itineraryData?.budgetFeasibility;

  if (!itineraryData || options.length === 0) {
    return (
      <div className="glass-panel p-8 sm:p-12 text-center space-y-5 animate-fadeIn border-[#C1121F]/20 bg-white/80">
        <div className="w-16 h-16 rounded-2xl bg-[#C1121F]/10 border border-[#C1121F]/30 flex items-center justify-center mx-auto text-[#C1121F] shadow-sm">
          <Calendar className="w-8 h-8" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold text-[#1A1816]">No Itinerary Loaded Yet</h2>
          <p className="text-sm text-[#1A1816]/70 font-medium">
            Explore destinations with AgentScout to generate a day-by-day plan with native cuisines, clustered routes, and budget tracking.
          </p>
        </div>
        {!readOnly && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onRegenerate && onRegenerate()}
              className="btn-primary text-sm shadow-md"
            >
              <Compass className="w-4 h-4" /> Go to Destination Scout
            </button>
            <button
              onClick={() => onEditInBuilder && onEditInBuilder()}
              className="btn-secondary text-sm shadow-xs"
            >
              <Edit3 className="w-4 h-4" /> Open Manual Builder
            </button>
          </div>
        )}
      </div>
    );
  }

  const getSlotIcon = (period, isNightSpecial) => {
    if (isNightSpecial) return <Moon className="w-4 h-4 text-purple-600" />;
    const p = (period || '').toLowerCase();
    if (p.includes('breakfast')) return <Coffee className="w-4 h-4 text-amber-600" />;
    if (p.includes('morning')) return <SunMedium className="w-4 h-4 text-amber-500" />;
    if (p.includes('lunch')) return <Utensils className="w-4 h-4 text-emerald-600" />;
    if (p.includes('afternoon')) return <Clock className="w-4 h-4 text-[#C1121F]" />;
    if (p.includes('dinner')) return <Utensils className="w-4 h-4 text-rose-600" />;
    return <Sunset className="w-4 h-4 text-indigo-500" />;
  };


  const sightseeingStopsCount = (activeDay?.slots || []).filter(
    (s) => !s.period?.toLowerCase().includes('breakfast') &&
           !s.period?.toLowerCase().includes('lunch') &&
           !s.period?.toLowerCase().includes('dinner')
  ).length;

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Top Header & Overview Bar */}
      <div className="glass-panel p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6 border-[#C1121F]/20 bg-gradient-to-br from-[#FFFFFF] via-[#FAF2E3]/90 to-[#FDF0D5]/80 shadow-lg">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-pink">
              <Sparkles className="w-3 h-3" /> AgentVoyager • Logistics & Route Architect
            </span>
            <span className="badge badge-emerald">
              {currentTrip?.durationDays || days.length} Days Itinerary
            </span>
            {budgetFeasibility?.status === 'feasible' && (
              <span className="badge badge-emerald flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Budget Approved
              </span>
            )}
            {budgetFeasibility?.status === 'tight_warning' && (
              <span className="badge badge-amber flex items-center gap-1 font-bold">
                <AlertTriangle className="w-3 h-3" /> Tight Budget
              </span>
            )}
            {budgetFeasibility?.status === 'impossible' && (
              <span className="badge badge-rose flex items-center gap-1 font-bold">
                <XCircle className="w-3 h-3" /> Budget Insufficient
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1816] tracking-tight">
            Itinerary Studio: <span className="text-[#C1121F]">{currentTrip?.destination}</span>
          </h1>
          <p className="text-sm text-[#1A1816]/70 font-medium leading-relaxed">
            {itineraryData.overview || `Detailed day-by-day travel plan curated with local highlights.`}
          </p>
        </div>

        {/* Global Itinerary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {!readOnly && (
            <>
              <button
                onClick={() => onSaveTrip && onSaveTrip({ ...currentTrip, itinerary: itineraryData })}
                className="btn-primary text-xs py-2 px-3.5 shadow-md flex-1 sm:flex-none flex items-center gap-1.5"
                title="Save this trip to My Trips"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-white" />
                <span>Save Trip</span>
              </button>

              <button
                onClick={() => onEditInBuilder && onEditInBuilder()}
                className="btn-secondary text-xs py-2 px-3.5 shadow-xs flex-1 sm:flex-none flex items-center gap-1.5"
                title="Open and edit every slot manually"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#C1121F]" />
                <span>Customize</span>
              </button>
            </>
          )}

          <button
            onClick={() => window.print()}
            className="btn-secondary text-xs py-2 px-3.5 shadow-xs flex-1 sm:flex-none flex items-center gap-1.5"
            title="Print or Save as PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Budget Feasibility Warning / Refusal Alert */}
      {budgetFeasibility && budgetFeasibility.status === 'impossible' && (
        <div className="p-5 sm:p-6 rounded-3xl bg-rose-50/95 border-2 border-rose-400 text-rose-950 shadow-lg space-y-3 animate-fadeIn">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-200/80 flex items-center justify-center shrink-0 text-rose-700">
              <XCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-extrabold text-rose-900">
                Budget Feasibility Alert: Not Viable in Provided Budget ({budgetFeasibility.userBudget} {currency})
              </h3>
              <p className="text-xs sm:text-sm text-rose-800 font-medium leading-relaxed">
                {budgetFeasibility.refusalMessage || budgetFeasibility.analysisMessage || 'The entered budget is lower than the realistic cost required for stays, meals, transit, and attraction entrance tickets in this destination.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-white/80 border border-rose-200 text-xs">
            <div>
              <span className="text-[#1A1816]/60 block uppercase font-bold text-[10px]">Your Given Budget</span>
              <span className="text-base font-extrabold text-rose-600">
                {budgetFeasibility.userBudget} {currency}
              </span>
            </div>
            <div>
              <span className="text-[#1A1816]/60 block uppercase font-bold text-[10px]">Minimum Realistic Budget Needed</span>
              <span className="text-base font-extrabold text-emerald-700">
                ~{budgetFeasibility.minimumRequiredBudget || budgetFeasibility.totalEstimatedCost} {currency}
              </span>
            </div>
          </div>

          {budgetFeasibility.advice && (
            <div className="text-xs text-rose-900 bg-rose-100/60 p-3 rounded-xl border border-rose-200 font-medium">
              💡 <strong>Agent Advice:</strong> {budgetFeasibility.advice}
            </div>
          )}
        </div>
      )}

      {/* Tight Budget Warning */}
      {budgetFeasibility && budgetFeasibility.status === 'tight_warning' && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/90 border border-amber-300 text-amber-900 shadow-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h4 className="font-extrabold text-amber-950 text-sm">
              Tight Budget Notice (~{budgetFeasibility.userBudget} {currency})
            </h4>
            <p className="font-medium text-amber-800 leading-relaxed">
              {budgetFeasibility.analysisMessage || 'This trip is achievable on a strict budget, but requires cost consciousness for dining and transit.'}
            </p>
            {budgetFeasibility.advice && (
              <p className="text-amber-900 font-semibold pt-1">
                👉 <strong>Optimization Tip:</strong> {budgetFeasibility.advice}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Option Style Selector */}
      {options.length > 1 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#1A1816]/70">
            <span className="font-bold uppercase tracking-wider text-[#1A1816]/85">Select Itinerary Option:</span>
            <span className="font-semibold text-[#C1121F]">{options.length} Variations Generated</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {options.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => {
                    setSelectedOptionId(opt.id);
                    setActiveDayIndex(0);
                  }}
                  className={`p-4 rounded-2xl cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-[#FAF2E3]/90 border-[#C1121F]/50 shadow-md shadow-pink-500/15'
                      : 'bg-white/75 border-[#C1121F]/15 hover:border-[#C1121F]/30 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-[#1A1816]">
                      {opt.title}
                    </span>
                    {opt.pace && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        opt.pace === 'Fast' ? 'bg-rose-100 text-rose-700' : 'bg-[#C1121F]/10 text-[#C1121F]'
                      }`}>
                        {opt.pace} Pace
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#1A1816]/70  mb-2 font-medium">
                    {opt.theme || opt.bestFor}
                  </p>
                  {opt.totalEstimatedCost && (
                    <div className="text-[11px] text-emerald-700 font-bold">
                      Est. ~{opt.totalEstimatedCost} {currency}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Day by Day Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#C1121F]/20/50 no-scrollbar">
        {days.map((day, idx) => {
          const isActive = activeDayIndex === idx;
          return (
            <button
              key={day.dayNumber || idx}
              onClick={() => setActiveDayIndex(idx)}
              className={`flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white shadow-md shadow-pink-500/25'
                  : 'bg-white/80 border border-[#C1121F]/15 text-[#1A1816]/85 hover:text-[#C1121F] hover:bg-[#FAF2E3]'
              }`}
            >
              <span>Day {day.dayNumber || idx + 1}</span>
              {day.estimatedDailyCost && (
                <span className="text-[10px] opacity-80 hidden sm:inline">
                  (~{day.estimatedDailyCost} {currency})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Day Content */}
      {activeDay ? (
        <div className="space-y-5 sm:space-y-6">
          {/* Day Title, Geographic Cluster & Focus Banner */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-pink-50 via-rose-50 to-pink-50 border border-[#C1121F]/20 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#C1121F] uppercase tracking-wider">
                  Day {activeDay.dayNumber || activeDayIndex + 1} Plan
                </span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#C1121F]/10 text-[#780000] font-bold flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#C1121F]" /> 08:00 AM – 09:00 PM+
                </span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center gap-1">
                  <Layers className="w-3 h-3 text-emerald-600" /> {sightseeingStopsCount} Sightseeing Stops + Meals
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#1A1816]">
                {activeDay.title || `Day ${activeDayIndex + 1}`}
              </h2>
              {activeDay.theme && (
                <p className="text-xs text-[#1A1816]/70 font-medium">
                  {activeDay.theme}
                </p>
              )}
              {activeDay.clusterZone && (
                <div className="flex items-center gap-1.5 text-xs text-[#780000] font-semibold pt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#C1121F] shrink-0" />
                  <span><strong>Route Cluster:</strong> {activeDay.clusterZone}</span>
                </div>
              )}
            </div>

            <div className="flex flex-row md:flex-col items-center md:items-end justify-between border-t md:border-t-0 border-[#1A1816]/10 pt-2 md:pt-0">
              <span className="text-[10px] uppercase text-[#1A1816]/60 font-bold block">Day Total Budget</span>
              <span className="text-base font-extrabold text-emerald-700">
                ~{activeDay.estimatedDailyCost || (activeDay.slots || []).reduce((sum, s) => sum + (s.estimatedCost || 0), 0)} {currency}
              </span>
              {getInrConversionLabel(activeDay.estimatedDailyCost || (activeDay.slots || []).reduce((sum, s) => sum + (s.estimatedCost || 0), 0), currency, usdToInr) && (
                <span className="text-[11px] font-bold text-[#C1121F]">
                  {getInrConversionLabel(activeDay.estimatedDailyCost || (activeDay.slots || []).reduce((sum, s) => sum + (s.estimatedCost || 0), 0), currency, usdToInr)}
                </span>
              )}
            </div>
          </div>

          {/* Sequential Timeline of Stops (Can be 4, 5, 6, 7, 8+ stops) */}
          <div className="relative space-y-3 before:absolute before:inset-y-2 before:left-5 before:w-0.5 before:bg-pink-200/60 before:hidden md:before:block">
            {(activeDay.slots || []).map((slot, sIdx) => {
              const isMeal = slot.period?.toLowerCase().includes('breakfast') ||
                             slot.period?.toLowerCase().includes('lunch') ||
                             slot.period?.toLowerCase().includes('dinner');

              return (
                <div
                  key={slot.id || sIdx}
                  className={`glass-panel p-3.5 sm:p-4 transition-all flex flex-col md:flex-row md:items-start gap-3 sm:gap-4 relative z-10 ${
                    slot.isNightSpecial
                      ? 'border-purple-300 bg-gradient-to-r from-purple-50/70 via-pink-50/60 to-white/90 shadow-md'
                      : isMeal
                      ? 'border-[#C1121F]/20 bg-white/90 shadow-xs'
                      : 'hover:border-[#C1121F]/30 bg-white/85'
                  }`}
                >
                  {/* Left Column: Period, Time & Badges */}
                  <div className="md:w-40 lg:w-44 shrink-0 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-[#C1121F]/10 flex items-center justify-center shrink-0 border border-[#C1121F]/20 text-xs font-bold text-[#C1121F]">
                        {sIdx + 1}
                      </div>
                      <div className="flex items-center gap-1.5 font-bold text-sm text-[#1A1816]">
                        {getSlotIcon(slot.period, slot.isNightSpecial)}
                        <span>{slot.period || `Stop ${sIdx + 1}`}</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#C1121F] font-bold flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#C1121F]" />
                      <span>{slot.timeRange || 'Flexible timing'}</span>
                    </div>

                    {slot.isNightSpecial && (
                      <div className="inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 font-bold border border-purple-200">
                        <Star className="w-3 h-3 text-purple-600" /> Night Special Wonder
                      </div>
                    )}

                    {slot.openingHours && (
                      <div className="text-[10px] text-[#1A1816]/70 font-medium">
                        <strong className="text-[#1A1816]/85 block">Open Hours:</strong>
                        <span>{slot.openingHours}</span>
                      </div>
                    )}

                    {slot.estimatedCost !== undefined && (
                      <div className="text-[11px] font-extrabold text-emerald-700 pt-0.5">
                        {slot.estimatedCost > 0 ? `Est. ~${slot.estimatedCost} ${currency}` : 'Free Entry'}
                        {slot.estimatedCost > 0 && getInrConversionLabel(slot.estimatedCost, currency, usdToInr) && (
                          <span className="block text-[10px] font-bold text-[#C1121F]">
                            {getInrConversionLabel(slot.estimatedCost, currency, usdToInr)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Center Column: Main Activity Content & Logistics Breakdown */}
                  <div className="flex-1 min-w-0 space-y-2.5 border-t md:border-t-0 md:border-l border-[#1A1816]/10 pt-2.5 md:pt-0 md:pl-4">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <h3 className="text-lg sm:text-xl font-extrabold leading-tight tracking-tight text-[#1A1816]">
                          {slot.activity}
                        </h3>
                      </div>

                      {slot.location && (
                        <div className="flex items-center gap-1.5 text-sm text-[#C1121F] font-bold mb-1.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{slot.location}</span>
                        </div>
                      )}

                      <p className="text-xs sm:text-sm text-[#1A1816]/70 leading-relaxed font-medium">
                        {slot.description}
                      </p>
                    </div>

                    {/* Time Breakdown: Ghumne Ka Time + Travel Time + Traffic Buffer */}
                    {(slot.explorationTime || slot.duration || slot.travelTimeFromPrev || slot.trafficBuffer) && (
                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 rounded-xl border border-[#C1121F]/10 bg-[#FAF2E3]/60 px-3 py-2 text-[10px]">
                        {(slot.explorationTime || slot.duration) && (
                          <span className="font-semibold text-[#1A1816]/75">
                            <span className="mr-1 uppercase tracking-wide text-[9px] text-[#1A1816]/45">Duration</span>
                            {slot.explorationTime || slot.duration}
                          </span>
                        )}
                        {slot.travelTimeFromPrev && (
                          <span className="font-semibold text-[#C1121F]">
                            <span className="mr-1 uppercase tracking-wide text-[9px] text-[#1A1816]/45">Travel</span>
                            {slot.travelTimeFromPrev}
                          </span>
                        )}
                        {slot.trafficBuffer && (
                          <span className="font-semibold text-amber-700">
                            <span className="mr-1 uppercase tracking-wide text-[9px] text-[#1A1816]/45">Buffer</span>
                            {slot.trafficBuffer}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Insider Tip & Transit To Next */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-0.5">
                      {slot.insiderTip && (
                        <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-[11px] space-y-1">
                          <div className="flex items-center gap-1.5 font-bold text-amber-800">
                            <Lightbulb className="w-3.5 h-3.5 text-amber-600" /> Insider Tip
                          </div>
                          <p className="text-amber-900 text-[10px] leading-relaxed font-medium">
                            {slot.insiderTip}
                          </p>
                        </div>
                      )}

                      {slot.transportToNext && (
                        <div className="p-2.5 rounded-xl bg-sky-50/90 border border-sky-200 text-[11px] space-y-1">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5 font-bold text-sky-800">
                              <Navigation className="w-3.5 h-3.5 text-sky-600" />
                              <span>Transit: {slot.transportToNext.mode || 'Local Metro/Walk'}</span>
                            </div>
                            {slot.transportToNext.estimatedFare !== undefined && (
                              <span className="text-[10px] font-bold text-sky-900">
                                ~{slot.transportToNext.estimatedFare > 0 ? `${slot.transportToNext.estimatedFare} ${currency}` : 'Free'}
                              </span>
                            )}
                          </div>
                          <p className="text-sky-900 text-[10px] leading-relaxed font-medium">
                            {slot.transportToNext.route} {slot.transportToNext.notes && `• ${slot.transportToNext.notes}`}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Next/Prev Day Stepper */}
          <div className="flex items-center justify-between pt-4 border-t border-[#1A1816]/10">
            <button
              onClick={() => setActiveDayIndex(Math.max(0, activeDayIndex - 1))}
              disabled={activeDayIndex === 0}
              className="btn-secondary text-xs"
            >
              ← Previous Day
            </button>

            <span className="text-xs text-[#1A1816]/60 font-bold">
              Day {activeDayIndex + 1} of {days.length}
            </span>

            <button
              onClick={() => setActiveDayIndex(Math.min(days.length - 1, activeDayIndex + 1))}
              disabled={activeDayIndex === days.length - 1}
              className="btn-primary text-xs"
            >
              <span>Next Day</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="glass-panel p-8 text-center text-sm text-[#1A1816]/60 font-medium bg-white/80">
          No slots defined for this day. Click "Customize" to add activities.
        </div>
      )}

      {/* Cross-Module Navigation Footer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-2 sm:pt-4">
        <div 
          onClick={() => onOpenPacking && onOpenPacking()}
          className="glass-panel p-4 flex items-center justify-between cursor-pointer hover:border-[#C1121F]/50 group bg-white/80"
        >
          <div>
            <div className="text-xs font-bold text-[#C1121F]">Next Step</div>
            <div className="text-sm font-bold text-[#1A1816] group-hover:text-[#C1121F] transition-colors">Check Smart Packing Assistant</div>
            <div className="text-[11px] text-[#1A1816]/60 font-medium">Climate & activity tailored luggage list</div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-[#C1121F] group-hover:translate-x-1 transition-all" />
        </div>

        <div 
          onClick={() => onOpenBudget && onOpenBudget()}
          className="glass-panel p-4 flex items-center justify-between cursor-pointer hover:border-emerald-400 group bg-white/80"
        >
          <div>
            <div className="text-xs font-bold text-emerald-600">Cost Check</div>
            <div className="text-sm font-bold text-[#1A1816] group-hover:text-emerald-700 transition-colors">Run Budget Optimizer</div>
            <div className="text-[11px] text-[#1A1816]/60 font-medium">Discover smart savings & cost reductions</div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
        </div>
      </div>
    </div>
  );
}