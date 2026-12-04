import React from 'react'
import {
  Sparkles,
  MapPin,
  Calendar,
  Users,
  ArrowRight,
  ShieldCheck,
  Compass,
} from 'lucide-react'

export default function FeaturedTrips({ trips = [], onViewDetails, onRequestJoin }) {
  // Select up to 3 highlighted upcoming trips
  const featured = trips.slice(0, 3)

  if (featured.length === 0) return null

  return (
    <section className="w-full space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C1121F]" />
          <h2 className="font-brand font-black text-xl sm:text-2xl text-[#1A1816]">
            Featured Expeditions
          </h2>
        </div>
        <span className="text-xs text-[#1A1816]/65 font-bold uppercase tracking-wider">
          Hand-picked Voyages
        </span>
      </div>

      {/* Grid of Highlighted Expeditions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {featured.map((trip) => {
          const spots = trip.spotsRemaining ?? trip.spotsLeft ?? 2
          const routeString = typeof trip.route === 'string' ? trip.route : ''
          const routeStart = routeString.split(/→|➔|->/)[0]?.trim()
          const startLoc = trip.startingLocation || trip.startingPoint || trip.origin || routeStart || 'Starting point not provided'
          const destLoc = trip.destination || 'Destination to be confirmed'
          const hostName = trip.hostName || trip.host || trip.organizer || 'Host Explorer'

          return (
            <div
              key={trip.code || trip.id}
              onClick={() => onViewDetails(trip)}
              className="relative rounded-3xl overflow-hidden border border-[#C1121F]/20 shadow-xl group cursor-pointer hover:shadow-2xl transition-all duration-300 flex flex-col justify-between min-h-[360px]"
              style={{ background: '#141110' }}
            >
              {/* Cover Image Background */}
              <div className="absolute inset-0">
                <img
                  src={trip.coverImage || trip.image}
                  alt={trip.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/30" />
              </div>

              {/* Top Bar Metadata */}
              <div className="relative z-10 p-5 flex items-start justify-between">
                <span className="px-3 py-1 rounded-full bg-[#C1121F] text-[#FDF0D5] font-black text-[10px] uppercase tracking-wider shadow-md">
                  ★ FEATURED • {trip.category || 'High Altitude'}
                </span>
                <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-[#F5B82E] font-black text-[10px] uppercase tracking-wider border border-[#F5B82E]/30">
                  {spots} spots left
                </span>
              </div>

              {/* Bottom Card Content */}
              <div className="relative z-10 p-5 space-y-3">
                {/* Route */}
                <div className="flex items-center gap-1.5 text-xs text-[#F5B82E] font-bold">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{startLoc} → {destLoc}</span>
                </div>

                {/* Title */}
                <h3 className="font-brand font-black text-xl text-white drop-shadow-sm group-hover:text-[#F5B82E] transition-colors line-clamp-1">
                  {trip.title}
                </h3>

                {/* Short Description */}
                <p className="text-xs text-white/80 line-clamp-2 leading-relaxed">
                  {trip.description || trip.tagline || 'Experience extraordinary trails and authentic community companionship.'}
                </p>

                {/* Logistics Strip */}
                <div className="flex items-center justify-between text-xs text-white/90 pt-2 border-t border-white/15">
                  <div className="flex items-center gap-1.5 font-semibold text-[11px]">
                    <Calendar className="w-3.5 h-3.5 text-[#F5B82E]" />
                    <span>{trip.dates || 'Upcoming'}</span>
                  </div>
                  <div className="font-black text-xs text-[#F5B82E]">
                    {trip.cost || trip.budget || 'Shared Cost'}
                  </div>
                </div>

                {/* Host Info & View Details Button */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#F5B82E] text-[#1A1816] font-black text-xs flex items-center justify-center">
                      {(hostName || 'H').charAt(0).toUpperCase()}
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] text-white/60 leading-none">Organized by</p>
                      <p className="text-xs font-bold text-white leading-tight">{hostName}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onViewDetails(trip)
                    }}
                    className="px-4 py-1.5 rounded-full bg-white/90 hover:bg-white text-[#1A1816] font-black text-xs flex items-center gap-1.5 shadow-md group-hover:scale-105 active:scale-95 transition-all cursor-pointer"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#C1121F]" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
