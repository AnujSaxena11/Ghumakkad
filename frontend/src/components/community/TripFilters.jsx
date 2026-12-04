import React, { useState } from 'react'
import {
  Search,
  Filter,
  SlidersHorizontal,
  X,
  Calendar,
  Compass,
  ArrowUpDown,
  MapPin,
  Sparkles,
} from 'lucide-react'

export const INITIAL_FILTERS = {
  search: '',
  destination: '',
  startingLocation: '',
  startDate: '',
  endDate: '',
  category: 'All',
  duration: 'All', // 'All' | 'short' (<5) | 'medium' (5-7) | 'long' (8-10) | 'extended' (10+)
  budget: 'All', // 'All' | 'under-10k' | '10k-20k' | '20k-30k' | 'above-30k'
  spots: 'All', // 'All' | '1' | '2' | '3+'
  travelStyle: 'All', // 'All' | 'Adventure' | 'Backpacker' | 'Camping' | 'Leisure'
  sort: 'upcoming', // 'upcoming' | 'recent' | 'budget-asc' | 'spots-desc'
}

export default function TripFilters({
  filters = INITIAL_FILTERS,
  onChange,
  onReset,
  totalResults = 0,
}) {
  const [showAdvanced, setShowAdvanced] = useState(false)

  const handleField = (key, value) => {
    onChange({ ...filters, [key]: value })
  }

  const categories = [
    'All',
    'High Altitude',
    'Rainforest',
    'Desert',
    'Coastal',
    'Adventure',
    'Trekking',
    'Cultural',
  ]

  const sortOptions = [
    { id: 'upcoming', label: 'Earliest Upcoming' },
    { id: 'recent', label: 'Recently Published' },
    { id: 'budget-asc', label: 'Lowest Budget' },
    { id: 'spots-desc', label: 'Most Spots Open' },
  ]

  const activeFilterCount = [
    filters.category !== 'All',
    Boolean(filters.startingLocation),
    Boolean(filters.destination),
    Boolean(filters.startDate),
    Boolean(filters.endDate),
    filters.duration !== 'All',
    filters.budget !== 'All',
    filters.spots !== 'All',
    filters.travelStyle !== 'All',
  ].filter(Boolean).length

  return (
    <div className="w-full bg-white/90 backdrop-blur-md rounded-3xl p-4 sm:p-5 border border-[#C1121F]/15 shadow-sm space-y-4">
      {/* ─── TOP PRIMARY BAR: SEARCH & PRIMARY CATEGORIES ─── */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#1A1816]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by destination, starting city, trip code, or keywords..."
            value={filters.search}
            onChange={(e) => handleField('search', e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#FDF0D5]/50 border border-[#C1121F]/20 text-xs sm:text-sm text-[#1A1816] placeholder-[#1A1816]/45 focus:outline-none focus:border-[#C1121F] focus:ring-2 focus:ring-[#C1121F]/15 transition-all"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => handleField('search', '')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1A1816]/40 hover:text-[#C1121F] text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Action Controls: Advanced Toggle + Sort Dropdown */}
        <div className="flex items-center gap-2 self-end lg:self-center">
          {/* Advanced Filters Button */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              showAdvanced || activeFilterCount > 0
                ? 'bg-[#C1121F] text-[#FDF0D5] border-[#C1121F] shadow-sm'
                : 'bg-white text-[#1A1816] border-[#C1121F]/20 hover:border-[#C1121F]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#F5B82E] text-[#1A1816] text-[10px] font-black flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Sort Selector */}
          <div className="relative flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white border border-[#C1121F]/20 text-xs font-bold text-[#1A1816]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#C1121F]" />
            <select
              value={filters.sort}
              onChange={(e) => handleField('sort', e.target.value)}
              className="bg-transparent border-none text-xs font-bold text-[#1A1816] focus:outline-none cursor-pointer pr-1"
            >
              {sortOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ─── ADVANCED COLLAPSIBLE FILTER DRAWER ─── */}
      {showAdvanced && (
        <div className="pt-3 border-t border-[#1A1816]/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Starting Location */}
          <div>
            <label className="block font-bold text-[#1A1816] mb-1">Starting Location</label>
            <input
              type="text"
              placeholder="e.g. Delhi, Manali, Leh..."
              value={filters.startingLocation}
              onChange={(e) => handleField('startingLocation', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FDF0D5]/40 border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
            />
          </div>

          {/* Date Window */}
          <div>
            <label className="block font-bold text-[#1A1816] mb-1">Earliest Departure</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleField('startDate', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FDF0D5]/40 border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
            />
          </div>

          {/* Duration */}
          <div>
            <label className="block font-bold text-[#1A1816] mb-1">Trip Duration</label>
            <select
              value={filters.duration}
              onChange={(e) => handleField('duration', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FDF0D5]/40 border border-[#C1121F]/20 text-[#1A1816] font-medium focus:outline-none focus:border-[#C1121F] cursor-pointer"
            >
              <option value="All">Any Duration</option>
              <option value="short">Short (&lt; 5 Days)</option>
              <option value="medium">Medium (5 – 7 Days)</option>
              <option value="long">Long (8 – 10 Days)</option>
              <option value="extended">Extended (10+ Days)</option>
            </select>
          </div>

          {/* Budget Range */}
          <div>
            <label className="block font-bold text-[#1A1816] mb-1">Approx. Budget</label>
            <select
              value={filters.budget}
              onChange={(e) => handleField('budget', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FDF0D5]/40 border border-[#C1121F]/20 text-[#1A1816] font-medium focus:outline-none focus:border-[#C1121F] cursor-pointer"
            >
              <option value="All">Any Budget</option>
              <option value="under-10k">Budget (&lt; ₹10,000)</option>
              <option value="10k-20k">Moderate (₹10,000 – ₹20,000)</option>
              <option value="20k-30k">Comfort (₹20,000 – ₹30,000)</option>
              <option value="above-30k">Expedition Pro (&gt; ₹30,000)</option>
            </select>
          </div>

          {/* Available Spots */}
          <div>
            <label className="block font-bold text-[#1A1816] mb-1">Spots Remaining</label>
            <select
              value={filters.spots}
              onChange={(e) => handleField('spots', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FDF0D5]/40 border border-[#C1121F]/20 text-[#1A1816] font-medium focus:outline-none focus:border-[#C1121F] cursor-pointer"
            >
              <option value="All">Any Available Spots</option>
              <option value="1">At least 1 spot</option>
              <option value="2">At least 2 spots</option>
              <option value="3+">3 or more spots</option>
            </select>
          </div>

          {/* Travel Style */}
          <div>
            <label className="block font-bold text-[#1A1816] mb-1">Travel Style</label>
            <select
              value={filters.travelStyle}
              onChange={(e) => handleField('travelStyle', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FDF0D5]/40 border border-[#C1121F]/20 text-[#1A1816] font-medium focus:outline-none focus:border-[#C1121F] cursor-pointer"
            >
              <option value="All">All Styles</option>
              <option value="Adventure">High Altitude & Adventure</option>
              <option value="Backpacker">Backpacker & Budget</option>
              <option value="Camping">Wilderness & Camping</option>
              <option value="Leisure">Leisure & Relaxed</option>
            </select>
          </div>

          {/* Clear Filters Button */}
          <div className="sm:col-span-2 lg:col-span-2 flex items-end justify-end gap-2 pt-1">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="px-4 py-2 rounded-xl bg-[#C1121F]/10 hover:bg-[#C1121F]/20 text-[#C1121F] font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset All Filters</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAdvanced(false)}
              className="px-4 py-2 rounded-xl bg-white border border-[#1A1816]/15 hover:bg-[#FDF0D5]/60 text-[#1A1816] font-bold text-xs cursor-pointer"
            >
              Close Drawer
            </button>
          </div>
        </div>
      )}

      {/* ─── ACTIVE FILTER SUMMARY CHIPS ─── */}
      <div className="flex items-center justify-between text-xs text-[#1A1816]/75 pt-1">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[#C1121F]" />
          <span>
            Showing <strong>{totalResults}</strong> joinable {totalResults === 1 ? 'trip' : 'trips'}
          </span>
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="text-[11px] font-bold text-[#C1121F] hover:underline cursor-pointer"
          >
            Clear {activeFilterCount} active filters
          </button>
        )}
      </div>
    </div>
  )
}
