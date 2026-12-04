import React, { useState } from 'react'
import {
  Compass,
  X,
  Calendar,
  Users,
  MapPin,
  Sparkles,
  ShieldAlert,
  Image as ImageIcon,
  DollarSign,
  Clock,
} from 'lucide-react'
import { checkDateOverlap } from '../../services/communityService'

export default function CreateTripModal({
  onClose,
  onSubmit,
  userJoinedTrips = [],
  userCreatedTrips = [],
}) {
  const todayISO = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    title: '',
    startingLocation: '',
    destination: '',
    startDate: '',
    endDate: '',
    maxPeople: 6,
    budget: '',
    category: 'High Altitude',
    travelStyle: 'Adventure',
    description: '',
    coverImage: '',
    meetingPoint: '',
    requirements: '',
    activities: '',
  })

  const [errorMsg, setErrorMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleField = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }))
    if (errorMsg) setErrorMsg('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // 1. Validations
    if (!form.title.trim()) {
      setErrorMsg('Please enter a trip title.')
      return
    }
    if (!form.destination.trim()) {
      setErrorMsg('Please enter a destination.')
      return
    }
    if (!form.startDate || !form.endDate) {
      setErrorMsg('Please specify both start and end dates.')
      return
    }
    if (form.startDate < todayISO) {
      setErrorMsg('Start date cannot be in the past.')
      return
    }
    if (form.endDate < form.startDate) {
      setErrorMsg('End date cannot be earlier than start date.')
      return
    }
    const maxP = Number(form.maxPeople)
    if (isNaN(maxP) || maxP < 2 || maxP > 30) {
      setErrorMsg('Maximum travelers must be between 2 and 30.')
      return
    }
    if (form.budget && Number(form.budget.replace(/[^0-9]/g, '')) < 0) {
      setErrorMsg('Budget must be a non-negative amount.')
      return
    }

    // 2. Creator Date-Overlap Verification
    // A creator cannot schedule 2 overlapping trips of their own or overlap with an accepted membership!
    const candidateTrip = {
      title: form.title,
      startDate: form.startDate,
      endDate: form.endDate,
      dates: `${form.startDate} to ${form.endDate}`,
    }

    const allUserTrips = [...userJoinedTrips, ...userCreatedTrips]
    const overlap = checkDateOverlap(candidateTrip, allUserTrips)
    if (overlap.hasOverlap) {
      setErrorMsg(`Cannot create trip: You already have a confirmed trip during these dates (${overlap.conflictingTrip?.title || 'Existing Trip'}). Ghumakkad prohibits overlapping trip commitments.`)
      return
    }

    setSubmitting(true)
    setErrorMsg('')
    try {
      const activitiesArr = form.activities
        ? form.activities.split(',').map((s) => s.trim()).filter(Boolean)
        : ['Scenic trekking', 'Campfire briefing', 'Stargazing']

      await onSubmit({
        ...form,
        activities: activitiesArr,
      })
      onClose()
    } catch (err) {
      setErrorMsg(err.message || 'Failed to publish expedition. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl p-6 sm:p-7 border border-[#C1121F]/25 shadow-2xl relative bg-white max-h-[92vh] overflow-y-auto text-[#1A1816] animate-in zoom-in-95 duration-200"
        style={{
          background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF2E3 100%)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#1A1816]/10 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#C1121F] text-[#FDF0D5] flex items-center justify-center font-bold shadow-sm">
              <Compass className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="font-brand font-black text-lg sm:text-xl text-[#1A1816]">
                Host & Publish New Expedition
              </h2>
              <p className="text-[11px] text-[#1A1816]/65 font-medium">
                Create a public voyage, define capacity, and accept explorer join requests.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center cursor-pointer text-[#1A1816]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error Feedback */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Trip Name */}
          <div>
            <label className="block font-bold text-[#1A1816] mb-1">
              Trip Title <span className="text-[#C1121F]">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Spiti Valley High Altitude Loop"
              value={form.title}
              onChange={(e) => handleField('title', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
            />
          </div>

          {/* Starting Location & Destination */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#1A1816] mb-1">Starting Location</label>
              <input
                type="text"
                placeholder="e.g. Manali, Delhi, Chandigarh"
                value={form.startingLocation}
                onChange={(e) => handleField('startingLocation', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1A1816] mb-1">
                Destination <span className="text-[#C1121F]">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Kaza & Chandratal, Spiti"
                value={form.destination}
                onChange={(e) => handleField('destination', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              />
            </div>
          </div>

          {/* Date Window */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#1A1816] mb-1">
                Start Date <span className="text-[#C1121F]">*</span>
              </label>
              <input
                type="date"
                required
                min={todayISO}
                value={form.startDate}
                onChange={(e) => handleField('startDate', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1A1816] mb-1">
                End Date <span className="text-[#C1121F]">*</span>
              </label>
              <input
                type="date"
                required
                min={form.startDate || todayISO}
                value={form.endDate}
                onChange={(e) => handleField('endDate', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              />
            </div>
          </div>

          {/* Capacity, Budget & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-[#1A1816] mb-1">Max Travelers (Min 2)</label>
              <input
                type="number"
                min="2"
                max="30"
                value={form.maxPeople}
                onChange={(e) => handleField('maxPeople', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1A1816] mb-1">Est. Budget / Person (₹)</label>
              <input
                type="text"
                placeholder="e.g. 14,500"
                value={form.budget}
                onChange={(e) => handleField('budget', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1A1816] mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => handleField('category', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] font-medium focus:outline-none focus:border-[#C1121F]"
              >
                <option value="High Altitude">High Altitude</option>
                <option value="Rainforest">Rainforest</option>
                <option value="Desert">Desert</option>
                <option value="Coastal">Coastal</option>
                <option value="Adventure">Adventure</option>
                <option value="Trekking">Trekking</option>
                <option value="Cultural">Cultural</option>
                <option value="Leisure">Leisure</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block font-bold text-[#1A1816] mb-1">Trip Description</label>
            <textarea
              rows="2.5"
              placeholder="Outline the route, atmosphere, pace, and expectations for fellow explorers..."
              value={form.description}
              onChange={(e) => handleField('description', e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
            />
          </div>

          {/* Planned Activities & Meeting Point */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#1A1816] mb-1">Meeting Point</label>
              <input
                type="text"
                placeholder="e.g. Old Manali Bridge or Airport Terminal 1"
                value={form.meetingPoint}
                onChange={(e) => handleField('meetingPoint', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#1A1816] mb-1">Key Activities (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. High pass hike, River rafting, Stargazing"
                value={form.activities}
                onChange={(e) => handleField('activities', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
              />
            </div>
          </div>

          {/* Optional custom cover image */}
          <div>
            <label className="block font-bold text-[#1A1816] mb-1.5 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#C1121F]" />
              <span>Optional Custom Cover Image</span>
            </label>
            <input
              type="url"
              placeholder="Paste a photo URL if you want to add your own"
              value={form.coverImage}
              onChange={(e) => handleField('coverImage', e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl bg-white border border-[#C1121F]/20 text-[11px] text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-3 border-t border-[#1A1816]/10 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-black/5 hover:bg-black/10 text-[#1A1816] font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#C1121F] to-[#780000] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Trip to Community'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
