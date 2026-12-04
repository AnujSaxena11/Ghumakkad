import React, { useEffect, useState } from 'react'
import { Sparkles, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react'
import { api } from '../../services/aiApi'
import BudgetOptimizer from '../ai/BudgetOptimizer'
import '../../styles/aiStudio.css'

export default function TripBudgetTab({
  trip,
  isHost = false,
  aiTripData,
  setAiTripData,
  budgetPlan,
  setBudgetPlan,
  totalExpenseCost,
  expenses,
  newBudgetCat,
  setNewBudgetCat,
  showToast,
}) {
  const [aiOrigin, setAiOrigin] = useState(trip?.startingLocation || 'New Delhi, India')
  const [aiStyle, setAiStyle] = useState('Balanced Explorer')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiResult, setAiResult] = useState(null)

  useEffect(() => {
    if (aiTripData?.budgetPlan) {
      setAiResult(aiTripData.budgetPlan)
    }
  }, [aiTripData?.budgetPlan])

  const handleRunAiBudget = async () => {
    if (!isHost) return
    setAiLoading(true)
    setAiError('')
    try {
      const durationDays = Math.max(1, Number(trip?.totalDays || trip?.durationDays) || 4)
      const travelersCount = Math.max(1, Number(trip?.memberCount) || (Array.isArray(trip?.members) ? trip.members.length : 2))
      const res = await api.optimizeBudget({
        destination: trip?.destination || trip?.title || 'Manali, India',
        origin: aiOrigin || 'New Delhi, India',
        durationDays,
        travelersCount,
        travelStyle: aiStyle,
        targetBudget: Number(budgetPlan.totalTarget) || 25000,
        currency: 'INR',
      })
      if (res?.data) {
        const sharedTrip = {
          ...(aiTripData || {}),
          id: aiTripData?.id || `trip_${trip?.code || trip?.id || Date.now()}`,
          tripCode: trip?.code || String(trip?.id || ''),
          destination: trip?.destination || trip?.title || 'Manali, India',
          origin: aiOrigin || 'New Delhi, India',
          durationDays,
          budget: Number(budgetPlan.totalTarget) || 25000,
          currency: 'INR',
          travelStyle: aiStyle,
          travelGroup: `${travelersCount} Travelers`,
          budgetPlan: res.data,
        }
        await api.saveTrip(sharedTrip)
        setAiResult(res.data)
        setAiTripData?.(sharedTrip)
      } else {
        throw new Error('Could not generate AI budget estimate')
      }

      const saveUpdatedAiTrip = async (updated) => {
        if (!isHost || !updated) return
        await api.saveTrip({
          ...updated,
          id: updated.id || `trip_${trip?.code || trip?.id}`,
          tripCode: trip?.code || String(trip?.id || ''),
        })
        setAiTripData?.(updated)
      }
    } catch (err) {
      setAiError(err.message || 'AI Budget estimation failed')
    } finally {
      setAiLoading(false)
    }
  }

  const handleApplyAiBudget = () => {
    if (!aiResult?.costBreakdown) return
    const categories = Object.entries(aiResult.costBreakdown).map(([key, item]) => ({
      id: `cat-ai-${key}`,
      name: item.name || key,
      allocated: Number(item.optimized || item.baseline || 0),
    }))
    const recommendedTotal =
      Number(aiResult.optimizedTotal) ||
      categories.reduce((sum, c) => sum + c.allocated, 0)

    setBudgetPlan((prev) => ({
      ...prev,
      mode: 'ai',
      totalTarget: recommendedTotal,
      categories,
    }))
    if (showToast) {
      showToast(`Applied AgentFinancier budget (₹${recommendedTotal.toLocaleString()})!`)
    }
  }
  const totalAllocated = budgetPlan.categories.reduce(
    (sum, c) => sum + (Number(c.allocated) || 0),
    0
  )
  const remaining = (Number(budgetPlan.totalTarget) || 0) - totalExpenseCost
  const usagePct =
    budgetPlan.totalTarget > 0
      ? Math.min(100, Math.round((totalExpenseCost / budgetPlan.totalTarget) * 100))
      : 0

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div
        className="rounded-3xl p-5 sm:p-6 border shadow-sm space-y-5"
        style={{
          background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
          borderColor: 'rgba(193, 18, 31, 0.20)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1A1816]/10">
          <div>
            <h2 className="font-brand font-black text-lg text-[#1A1816]">
              Budget Planner: {trip.destination}
            </h2>
            <p className="text-xs text-[#1A1816]/65 mt-0.5">
              Review trip spending and the AI-generated budget estimate.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-white/90 border border-[#C1121F]/15 shadow-2xs">
            <p className="text-[10px] uppercase font-mono font-bold text-[#1A1816]/60">
              Total Target Budget
            </p>
            <div className="flex items-center gap-1 mt-1">
              <span className="font-black text-lg text-[#1A1816]">₹</span>
              <span className="font-black text-lg text-[#1A1816]">
                {Number(budgetPlan.totalTarget || 0).toLocaleString()}
              </span>
            </div>
            <p className="text-[10px] text-[#1A1816]/60 mt-1">
              Allocated: ₹{totalAllocated.toLocaleString()}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/90 border border-[#C1121F]/15 shadow-2xs">
            <p className="text-[10px] uppercase font-mono font-bold text-[#1A1816]/60">
              Actual Logged Spend
            </p>
            <p className="font-black text-xl text-[#C1121F] mt-0.5">
              ₹{totalExpenseCost.toLocaleString()}
            </p>
            <p className="text-[10px] text-[#1A1816]/60 mt-0.5">
              {usagePct}% of target used
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/90 border border-[#C1121F]/15 shadow-2xs">
            <p className="text-[10px] uppercase font-mono font-bold text-[#1A1816]/60">
              Remaining Budget
            </p>
            <p
              className={`font-black text-xl mt-0.5 ${
                remaining >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {remaining >= 0
                ? `₹${remaining.toLocaleString()}`
                : `-₹${Math.abs(remaining).toLocaleString()}`}
            </p>
            <p className="text-[10px] text-[#1A1816]/60 mt-0.5">
              {remaining >= 0 ? 'Within planned target' : 'Over planned target'}
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <div className="h-2 rounded-full bg-black/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                remaining >= 0 ? 'bg-[#C1121F]' : 'bg-rose-600'
              }`}
              style={{ width: `${usagePct}%` }}
            />
          </div>
        </div>

        {isHost && (
          <div className="p-4 rounded-2xl bg-white/95 border border-[#C1121F]/20 space-y-3 text-xs shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-[#1A1816]">
                <Sparkles className="w-4 h-4 text-[#C1121F]" />
                <span>AgentFinancier • AI Budget Assistant</span>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Live AI Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={aiOrigin}
                onChange={(e) => setAiOrigin(e.target.value)}
                placeholder="Starting city (e.g. Delhi, India)"
                className="px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              />
              <select
                value={aiStyle}
                onChange={(e) => setAiStyle(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              >
                <option value="Budget Backpacking">Budget Backpacking</option>
                <option value="Balanced Explorer">Balanced Explorer</option>
                <option value="Mid-Range Comfort">Mid-Range Comfort</option>
                <option value="Luxury">Luxury</option>
              </select>
              <button
                type="button"
                onClick={handleRunAiBudget}
                disabled={aiLoading}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#C1121F] via-[#9E1B32] to-[#780000] text-[#FDF0D5] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Estimating...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Estimate with AI</span>
                  </>
                )}
              </button>
            </div>

            {aiError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            {aiResult && (
              <div className="p-3 rounded-xl bg-[#FAF2E3]/70 border border-[#C1121F]/15 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#1A1816]">
                      {aiResult.tripFeasibility?.verdictHeadline || 'AI Budget Breakdown Ready'}
                    </p>
                    <p className="text-[11px] text-[#1A1816]/70 mt-0.5">
                      {aiResult.tripFeasibility?.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyAiBudget}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Apply ₹{Number(aiResult.optimizedTotal || 0).toLocaleString()} Plan</span>
                  </button>
                </div>
                {aiResult.optimizationHacks?.length > 0 && (
                  <div className="text-[11px] text-[#1A1816]/75 pt-1 border-t border-[#1A1816]/10">
                    <strong className="text-[#C1121F]">Top Saving Tip:</strong> {aiResult.optimizationHacks[0].action}
                  </div>
                )}
              </div>
            )}

            {(aiTripData?.budgetPlan || aiResult) && (
              <div className="ai-studio-root pt-2">
                <BudgetOptimizer
                  currentTrip={{
                    ...(aiTripData || {}),
                    destination: aiTripData?.destination || trip?.destination || trip?.title,
                    origin: aiTripData?.origin || aiOrigin,
                    durationDays: aiTripData?.durationDays || Number(trip?.totalDays || trip?.durationDays) || 4,
                    budget: aiTripData?.budget || Number(budgetPlan.totalTarget) || 25000,
                    currency: aiTripData?.currency || 'INR',
                    budgetPlan: aiResult || aiTripData?.budgetPlan,
                  }}
                  currency={aiTripData?.currency || 'INR'}
                  onTripUpdated={(updated) => {
                    saveUpdatedAiTrip(updated).catch((err) => {
                      setAiError(err.message || 'Failed to share updated AI budget.')
                    })
                  }}
                />
              </div>
            )}
          </div>
        )}

        {!isHost && aiTripData?.budgetPlan && (
          <div className="ai-studio-root">
            <BudgetOptimizer
              currentTrip={{
                ...(aiTripData || {}),
                destination: aiTripData?.destination || trip?.destination || trip?.title,
                durationDays: aiTripData?.durationDays || Number(trip?.totalDays || trip?.durationDays) || 4,
                budgetPlan: aiTripData.budgetPlan,
              }}
              currency={aiTripData?.currency || 'INR'}
              readOnly
            />
          </div>
        )}

        {!isHost && !aiTripData?.budgetPlan && (
          <div className="rounded-3xl border border-dashed border-[#C1121F]/25 bg-white/70 px-6 py-10 text-center">
            <Sparkles className="mx-auto h-7 w-7 text-[#C1121F]/70" />
            <h3 className="mt-3 text-sm font-bold text-[#1A1816]">AI budget estimate not ready yet</h3>
            <p className="mt-1 text-xs text-[#1A1816]/60">
              The trip host will generate and share the budget estimate here.
            </p>
          </div>
        )}

        {isHost && <div className="space-y-2.5">
          <h3 className="font-bold text-sm text-[#1A1816]">Category Allocation vs Actual Spend</h3>
          <div className="space-y-2">
            {budgetPlan.categories.map((cat) => {
              const spent = expenses
                .filter((e) => (e.category || 'General').toLowerCase() === cat.name.toLowerCase())
                .reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
              const alloc = Number(cat.allocated) || 0
              const pct = alloc > 0 ? Math.min(100, Math.round((spent / alloc) * 100)) : 0
              return (
                <div
                  key={cat.id}
                  className="p-3 rounded-2xl bg-white/95 border border-[#C1121F]/12 space-y-2 text-xs shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#1A1816]">{cat.name}</p>
                      <p className="text-[10px] text-[#1A1816]/60 font-mono">
                        Spent: ₹{spent.toLocaleString()} of ₹{alloc.toLocaleString()} ({pct}%)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#1A1816]/60 font-mono">
                        Limit: ₹{alloc.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/5 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        spent > alloc ? 'bg-rose-600' : 'bg-emerald-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

        </div>}
      </div>
    </div>
  )
}
