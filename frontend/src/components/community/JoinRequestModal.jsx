import React, { useState } from 'react'
import {
  Send,
  X,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  MapPin,
  Sparkles,
  AlertTriangle,
} from 'lucide-react'
import { checkDateOverlap, checkPendingOverlap } from '../../services/communityService'

export default function JoinRequestModal({
  trip,
  onClose,
  onSubmit,
  userJoinedTrips = [],
  sentRequests = [],
}) {
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  if (!trip) return null

  // Overlap checks
  const overlap = checkDateOverlap(trip, userJoinedTrips)
  const pendingOverlap = checkPendingOverlap(trip, sentRequests)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (overlap.hasOverlap) {
      setErrorMsg(overlap.message)
      return
    }

    setSubmitting(true)
    setErrorMsg('')
    try {
      await onSubmit(trip, message)
      onClose()
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit join request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl p-6 border shadow-2xl relative text-[#1A1816] animate-in zoom-in-95 duration-200"
        style={{
          background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF3E4 100%)',
          borderColor: 'rgba(193, 18, 31, 0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/10 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center font-bold text-sm">
              ✈
            </div>
            <div>
              <h3 className="font-brand font-black text-lg text-[#1A1816]">
                Request to Join Crew
              </h3>
              <p className="text-xs text-[#C1121F] font-bold">
                {trip.title} (#{trip.code || trip.id})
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

        {/* Overlap Error Warning (BLOCKS SUBMISSION) */}
        {overlap.hasOverlap ? (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-600/30 text-xs text-rose-950 mb-4 space-y-1.5">
            <div className="flex items-center gap-2 font-black text-rose-900">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Overlapping Trip Conflict</span>
            </div>
            <p className="leading-relaxed">{overlap.message}</p>
            <p className="text-[11px] text-rose-800">
              You must leave your conflicting accepted trip or pick non-overlapping dates to join this expedition.
            </p>
          </div>
        ) : pendingOverlap.hasPendingOverlap ? (
          /* Advisory Warning for pending request */
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-600/25 text-xs text-amber-900 mb-4 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{pendingOverlap.message}</span>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-[#FAF0DC] border border-[#C1121F]/15 text-xs text-[#1A1816]/80 mb-4 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#C1121F] shrink-0" />
            <span>
              Your request will be sent directly to <strong>{trip.hostName || trip.host || 'the Host'}</strong> for review.
            </span>
          </div>
        )}

        {/* Trip Logistics Snapshot */}
        <div className="p-3 rounded-2xl bg-white border border-[#C1121F]/15 text-xs space-y-1.5 mb-4 shadow-2xs">
          <div className="flex items-center justify-between text-[#1A1816]/80">
            <span className="flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5 text-[#C1121F]" /> Travel Window:
            </span>
            <strong className="text-[#1A1816] font-semibold">{trip.dates}</strong>
          </div>
          <div className="flex items-center justify-between text-[#1A1816]/80">
            <span className="flex items-center gap-1.5 font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#C1121F]" /> Destination:
            </span>
            <strong className="text-[#1A1816] font-semibold">{trip.destination}</strong>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-[#1A1816] mb-1">
              Note to Host / Equipment & Fitness Summary (Optional)
            </label>
            <textarea
              rows="3"
              disabled={overlap.hasOverlap || submitting}
              placeholder="Mention your prior high-altitude or trekking experience, available gear, or reason for joining..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#C1121F]/20 text-xs text-[#1A1816] focus:outline-none focus:border-[#C1121F] disabled:opacity-50"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-600 font-bold">{errorMsg}</p>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#1A1816]/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-black/5 hover:bg-black/10 text-[#1A1816] font-bold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={overlap.hasOverlap || submitting}
              className="px-5 py-2 rounded-full bg-gradient-to-r from-[#C1121F] to-[#780000] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Sending Request...' : 'Send Join Request'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
