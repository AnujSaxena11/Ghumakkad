import React, { useState } from 'react'
import { Plus, CheckCircle2, X, Sparkles, Loader2, MapPin, Clock, Route } from 'lucide-react'
import { api } from '../../services/aiApi'
import ItineraryStudio from '../ai/ItineraryStudio'
import ManualTripBuilder from '../ai/ManualTripBuilder'
import '../../styles/aiStudio.css'

export default function TripItineraryTab({
  trip,
  isHost = false,
  aiTripData,
  setAiTripData,
  itineraryStages,
  setItineraryStages,
  showAddStageModal,
  setShowAddStageModal,
  newStage,
  setNewStage,
  handleAddStageSubmit,
  setActiveTab,
  showToast,
}) {
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiError, setAiError] = useState('')
  const [showManualStudio, setShowManualStudio] = useState(false)
  const [activeStageDayIndex, setActiveStageDayIndex] = useState(0)

  const hasRichAiItinerary = Boolean(aiTripData?.itinerary?.options?.length > 0)

  const handleGenerateAiItinerary = async () => {
    if (!trip || aiGenerating) return
    setAiGenerating(true)
    setAiError('')
    try {
      const dest = trip.destination || trip.title || 'Manali, India'
      const days = Math.max(1, Math.min(14, Number(trip.totalDays || trip.durationDays) || 4))
      const budgetNum = Number(aiTripData?.budget) || 25000
      const currency = aiTripData?.currency || 'INR'

      const res = await api.generateItinerary({
        destination: dest,
        origin: aiTripData?.origin || trip.startingLocation || 'New Delhi, India',
        days,
        budget: budgetNum,
        currency,
        travelStyle: aiTripData?.travelStyle || 'Balanced Explorer',
        travelGroup: `${trip.memberCount || 2} Travelers`,
      })
      const aiDays = res?.data?.options?.[0]?.days || []
      if (aiDays.length === 0) {
        throw new Error('AI did not return itinerary days. Please try again.')
      }

      const generatedStages = aiDays.map((d) => ({
        day: `Day ${d.dayNumber}`,
        title: d.title || `Day ${d.dayNumber} Exploration`,
        slots: (d.slots || []).map((slot) => ({
          timeRange: slot.timeRange || slot.period || 'Flexible timing',
          period: slot.period || 'Activity',
          activity: slot.activity || slot.period || 'Activity',
          location: slot.location,
          description: slot.description,
          estimatedCost: slot.estimatedCost,
          transportToNext: slot.transportToNext,
        })),
        desc: (d.slots || [])
          .map((s) => `${s.timeRange || s.period}: ${s.activity}${s.location ? ` (${s.location})` : ''}`)
          .join(' • '),
        time: d.slots?.[0]?.timeRange || '08:00 AM – 09:00 PM',
        milestone: d.clusterZone || d.theme || dest,
      }))

      if (setItineraryStages) {
        setItineraryStages(generatedStages)
      }
      setActiveStageDayIndex(0)
      const updatedAiTrip = {
          ...(aiTripData || {}),
          id: `trip_${trip.code || Date.now()}`,
          tripCode: trip.code,
          destination: dest,
          origin: aiTripData?.origin || trip.startingLocation || 'New Delhi, India',
          durationDays: days,
          budget: budgetNum,
          currency,
          travelStyle: aiTripData?.travelStyle || 'Balanced Explorer',
          travelGroup: aiTripData?.travelGroup || `${trip.memberCount || 2} Travelers`,
          itinerary: res.data,
      }
      if (setAiTripData) {
        setAiTripData(updatedAiTrip)
      }
      try {
        await api.saveTrip(updatedAiTrip)
      } catch (err) {
        console.warn('Shared itinerary persistence failed:', err)
      }
      setShowManualStudio(false)
      if (showToast) {
        showToast(`AI Voyager crafted a ${generatedStages.length}-day itinerary for ${dest}!`)
      }
    } catch (err) {
      setAiError(err.message || 'Failed to generate AI itinerary')
    } finally {
      setAiGenerating(false)
    }
  }

  const activeAiTripObj = aiTripData || {
    id: `trip_${trip?.code || 'local'}`,
    destination: trip?.destination || trip?.title || 'Destination',
    origin: trip?.startingLocation || 'New Delhi, India',
    durationDays: Number(trip?.totalDays || trip?.durationDays) || 4,
    budget: 25000,
    currency: 'INR',
    travelStyle: 'Balanced Explorer',
    travelGroup: `${trip?.memberCount || 2} Travelers`,
    itinerary: null,
  }

  return (
    <>
      <div className="space-y-4 animate-in fade-in duration-300">
        {/* Top Action Header */}
        <div
          className="rounded-3xl p-5 sm:p-6 border shadow-sm"
          style={{
            background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
            borderColor: 'rgba(193, 18, 31, 0.20)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1A1816]/10 mb-4">
            <div>
              <h2 className="font-brand font-black text-lg text-[#1A1816]">
                Itinerary Builder & Milestone Tracker
              </h2>
              <p className="text-xs text-[#1A1816]/65 mt-0.5">
                {hasRichAiItinerary
                  ? 'Full AI-crafted day-by-day schedule with transit times and custom milestones.'
                  : 'Manage day-by-day expedition time slots or auto-craft an itinerary with AgentVoyager AI.'}
              </p>
            </div>
            {isHost && (
              <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateAiItinerary}
                disabled={aiGenerating}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5B82E] hover:bg-[#E5A81E] text-[#1A1816] border border-[#D4A220] font-black text-xs uppercase tracking-wider shadow-sm cursor-pointer hover:scale-105 active:scale-95 transition-all disabled:opacity-60"
              >
                {aiGenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating AI Plan...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{hasRichAiItinerary ? 'Regenerate AI Plan' : 'Generate with AI'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowAddStageModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm cursor-pointer hover:scale-105 active:scale-95 transition-all"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Add Stage</span>
              </button>
              </div>
            )}
          </div>

          {aiError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {aiError}
            </div>
          )}

          {/* Rich Formatted AI Itinerary Studio */}
          {hasRichAiItinerary && !showManualStudio && (
            <div className="ai-studio-root">
              <ItineraryStudio
                currentTrip={activeAiTripObj}
                currency={activeAiTripObj.currency || 'INR'}
                readOnly={!isHost}
                onSaveTrip={(updated) => {
                  if (setAiTripData && updated) setAiTripData(updated)
                  api.saveTrip(updated).catch((err) => console.warn('Shared itinerary save failed:', err))
                  showToast?.('Itinerary changes saved to this expedition!')
                }}
                onEditInBuilder={() => setShowManualStudio(true)}
                onOpenPacking={() => setActiveTab?.('packing')}
                onOpenBudget={() => setActiveTab?.('budget')}
                onRegenerate={handleGenerateAiItinerary}
              />
            </div>
          )}

          {/* Optional Manual Studio Editor */}
          {showManualStudio && (
            <div className="ai-studio-root space-y-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowManualStudio(false)}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-[#C1121F]/25 text-xs font-bold text-[#C1121F] cursor-pointer"
                >
                  ← Back to Formatted Itinerary
                </button>
              </div>
              <ManualTripBuilder
                currentTrip={activeAiTripObj}
                currency={activeAiTripObj.currency || 'INR'}
                onSaveTrip={(updated) => {
                  if (setAiTripData && updated) setAiTripData(updated)
                  api.saveTrip(updated).catch((err) => console.warn('Shared itinerary save failed:', err))
                  setShowManualStudio(false)
                  showToast?.('Manual itinerary edits saved!')
                }}
                onTripUpdated={(updated) => {
                  if (setAiTripData && updated) setAiTripData(updated)
                }}
              />
            </div>
          )}

          {/* Day-by-day itinerary for trips with milestone stages but no rich itinerary */}
          {!hasRichAiItinerary && (
            <div className="space-y-3">
              {itineraryStages.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-[#C1121F]/25 bg-white/60 text-center space-y-2">
                  <Sparkles className="w-6 h-6 text-[#C1121F] mx-auto" />
                  <p className="text-sm font-bold text-[#1A1816]">No itinerary stages yet</p>
                  <p className="text-xs text-[#1A1816]/65 max-w-md mx-auto">
                    Click <strong>Generate with AI</strong> above to build a full day-by-day schedule with timings and transport, or click <strong>Add Stage</strong> to build manually.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C1121F]/10 text-[#C1121F]">
                        <Route className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#C1121F]">
                          Your daily route
                        </p>
                        <p className="text-xs font-semibold text-[#1A1816]/60">
                          Choose a day to explore its schedule
                        </p>
                      </div>
                    </div>
                    <span className="hidden sm:inline-flex rounded-full border border-[#C1121F]/15 bg-white/70 px-3 py-1 text-[10px] font-bold text-[#1A1816]/60">
                      {itineraryStages.length} days planned
                    </span>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {itineraryStages.map((stage, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveStageDayIndex(idx)}
                        aria-current={activeStageDayIndex === idx ? 'step' : undefined}
                        className={`group inline-flex min-w-[92px] items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition-all duration-200 ${
                          activeStageDayIndex === idx
                            ? 'border-[#C1121F] bg-gradient-to-br from-[#C1121F] to-[#9E1B32] text-white shadow-lg shadow-[#C1121F]/20'
                            : 'border-[#C1121F]/15 bg-white/80 text-[#1A1816]/75 hover:-translate-y-0.5 hover:border-[#C1121F]/35 hover:bg-white'
                        }`}
                      >
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                          activeStageDayIndex === idx ? 'bg-white/15 text-white' : 'bg-[#C1121F]/8 text-[#C1121F]'
                        }`}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-xs font-extrabold whitespace-nowrap">{stage.day}</span>
                      </button>
                    ))}
                  </div>
                  {itineraryStages[activeStageDayIndex] && (
                    <div className="overflow-hidden rounded-[1.75rem] border border-[#C1121F]/15 bg-white/90 shadow-[0_14px_40px_rgba(120,0,0,0.07)]">
                      <div className="relative overflow-hidden border-b border-[#C1121F]/10 bg-gradient-to-r from-[#FAF2E3] via-white to-[#FDF0D5] px-5 py-5 sm:px-7">
                        <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-[#C1121F]/5 blur-2xl" />
                        <div className="relative flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C1121F]/15 bg-white/80 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#C1121F]">
                              <Sparkles className="h-3 w-3" />
                              {itineraryStages[activeStageDayIndex].day}
                            </span>
                            <h3 className="max-w-2xl text-lg font-black tracking-tight text-[#1A1816] sm:text-xl">
                              {itineraryStages[activeStageDayIndex].title}
                            </h3>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-[#1A1816]/60">
                              <span className="inline-flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-[#C1121F]" />
                                {itineraryStages[activeStageDayIndex].time}
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 text-[#C1121F]" />
                                {itineraryStages[activeStageDayIndex].milestone}
                              </span>
                            </div>
                          </div>
                          <div className="hidden h-12 w-12 items-center justify-center rounded-2xl border border-[#C1121F]/10 bg-white/80 text-[#C1121F] shadow-sm sm:flex">
                            <Route className="h-5 w-5" />
                          </div>
                        </div>
                      </div>

                      <div className="p-4 sm:p-6">
                        <div className="relative space-y-3 before:absolute before:bottom-5 before:left-[15px] before:top-5 before:w-px before:bg-gradient-to-b before:from-[#C1121F]/40 before:via-[#C1121F]/15 before:to-transparent">
                          {(itineraryStages[activeStageDayIndex].slots?.length
                            ? itineraryStages[activeStageDayIndex].slots
                            : itineraryStages[activeStageDayIndex].desc.split(' • ').filter(Boolean).map((text) => ({ activity: text }))
                          ).map((slot, slotIdx) => (
                            <div key={slotIdx} className="relative flex gap-3 sm:gap-4">
                              <span className="relative z-10 mt-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#C1121F] text-[10px] font-black text-white shadow-[0_0_0_1px_rgba(193,18,31,0.18)]">
                                {slotIdx + 1}
                              </span>
                              <div className="min-w-0 flex-1 rounded-2xl border border-[#C1121F]/10 bg-gradient-to-br from-[#FFFCF5] to-white p-3.5 shadow-sm transition-all hover:border-[#C1121F]/25 hover:shadow-md sm:p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#C1121F]/8 px-2 py-1 text-[10px] font-extrabold text-[#9E1B32]">
                                    <Clock className="h-3 w-3" />
                                    {slot.timeRange || 'On the way'}
                                  </span>
                                  {slot.period && (
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#1A1816]/40">
                                      {slot.period}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-2 text-sm font-bold leading-snug text-[#1A1816]">
                                  {slot.activity}
                                </p>
                                {slot.location && (
                                  <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#C1121F]">
                                    <MapPin className="h-3 w-3 shrink-0" />
                                    {slot.location}
                                  </p>
                                )}
                                {slot.description && (
                                  <p className="mt-1.5 text-xs leading-relaxed text-[#1A1816]/60">
                                    {slot.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-[#1A1816]/8 pt-4">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" />
                            Route verified
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveStageDayIndex((idx) => Math.max(0, idx - 1))}
                              disabled={activeStageDayIndex === 0}
                              className="rounded-full border border-[#C1121F]/15 bg-white px-3 py-1.5 text-[11px] font-bold text-[#1A1816]/70 transition hover:border-[#C1121F]/35 hover:text-[#C1121F] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Previous
                            </button>
                            <span className="text-[10px] font-bold text-[#1A1816]/45">
                              {activeStageDayIndex + 1} / {itineraryStages.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveStageDayIndex((idx) => Math.min(itineraryStages.length - 1, idx + 1))}
                              disabled={activeStageDayIndex === itineraryStages.length - 1}
                              className="rounded-full bg-[#C1121F] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#9E1B32] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Next day
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      {/* MODAL: ADD ITINERARY STAGE */}
      {showAddStageModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setShowAddStageModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-5 border shadow-2xl relative"
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF2E3 100%)',
              borderColor: 'rgba(193, 18, 31, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/10 mb-3">
              <h3 className="font-brand font-black text-sm text-[#1A1816]">Add Itinerary Stage</h3>
              <button
                type="button"
                onClick={() => setShowAddStageModal(false)}
                className="w-7 h-7 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center cursor-pointer text-[#1A1816]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddStageSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1A1816] mb-1">Day Tag</label>
                  <input
                    type="text"
                    required
                    value={newStage.day}
                    onChange={(e) => setNewStage({ ...newStage, day: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1A1816] mb-1">Time Slot</label>
                  <input
                    type="text"
                    required
                    value={newStage.time}
                    onChange={(e) => setNewStage({ ...newStage, time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1A1816] mb-1">Stage Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kunzum La Summit Crossing"
                  value={newStage.title}
                  onChange={(e) => setNewStage({ ...newStage, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#1A1816] mb-1">Description</label>
                <textarea
                  rows="3"
                  placeholder="Detailed description of transit, hiking elevation, or campsite..."
                  value={newStage.desc}
                  onChange={(e) => setNewStage({ ...newStage, desc: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#1A1816] mb-1">Milestone Tag</label>
                <input
                  type="text"
                  placeholder="e.g. Summit High Pass Reached"
                  value={newStage.milestone}
                  onChange={(e) => setNewStage({ ...newStage, milestone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddStageModal(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-black/5 hover:bg-black/10 text-[#1A1816] font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-[#C1121F] text-[#FDF0D5] font-bold"
                >
                  Add Stage
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
