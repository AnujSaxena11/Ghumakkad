import React from 'react'
import {
  Compass,
  Calculator,
  CalendarCheck,
  Users,
  Bot,
  ShieldCheck,
  Sparkles,
  MapPin,
  Clock,
  CloudSun,
  CheckCircle2,
} from 'lucide-react'

export default function Features() {
  return (
    <section
      id="features"
      className="relative py-14 sm:py-18 lg:py-20 px-4 sm:px-8 lg:px-16 bg-[#FDF0D5] text-[#1A1816] overflow-hidden selection:bg-[#C1121F] selection:text-[#FDF0D5]"
    >
      {/* ─── AMBIENT WARM CREAM ILLUMINATION ─── */}
      <div className="absolute top-1/4 -left-32 w-[500px] h-[500px] bg-gradient-to-tr from-[#C1121F]/8 via-[#FDF0D5] to-transparent rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-0 w-[450px] h-[450px] bg-gradient-to-bl from-[#C1121F]/6 via-[#F5E5C9]/80 to-transparent rounded-full blur-[130px] pointer-events-none" />

      {/* Subtle Sandstone Grain */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(193, 18, 31, 0.4) 1px, transparent 0)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto flex flex-col gap-6 sm:gap-8">
        
        {/* ─── 1. COMPACT SECTION HEADER ─── */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#1A1816]/10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/70 backdrop-blur-md border border-[#C1121F]/20 shadow-xs mb-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C1121F] animate-pulse" />
              <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-[#C1121F]">
                02 • INTELLIGENT TRAVEL ECOSYSTEM
              </span>
            </div>

            <h2 className="font-brand font-black text-2xl sm:text-4xl lg:text-[2.6rem] tracking-tight leading-tight text-[#1A1816]">
              Everything you need. <span className="text-[#C1121F]">From first spark to booking.</span>
            </h2>
          </div>

          <p className="text-xs sm:text-sm text-[#1A1816]/75 font-sans max-w-sm leading-relaxed">
            Algorithmic destination discovery, real-time budget forecasting, day-by-day itineraries, traveler matchmaking, and autonomous hotel & transit booking.
          </p>
        </div>

        {/* ─── 2. COMPACT BENTO GRID (CREAM GLASS CARDS, BLACK FONTS, CRIMSON ACCENTS) ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">

          {/* ─── BENTO CARD 1 (SPAN 7): DESTINATION RECOMMENDATION ENGINE ─── */}
          <div
            className="lg:col-span-7 rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col justify-between group transition-all duration-300 relative overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.85) 0%, rgba(253, 240, 213, 0.65) 100%)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1.2px solid rgba(193, 18, 31, 0.15)',
              boxShadow: '0 12px 30px -8px rgba(130, 80, 40, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
            }}
          >
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#C1121F]/10 border border-[#C1121F]/20 flex items-center justify-center text-[#C1121F] shadow-xs group-hover:scale-105 transition-transform">
                  <Compass className="w-4.5 h-4.5" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#C1121F]/10 text-[#C1121F] border border-[#C1121F]/20">
                    Live Alerts Active
                  </span>
                  <span className="text-[11px] font-mono font-bold text-[#1A1816]/40">01</span>
                </div>
              </div>

              <h3 className="font-brand font-black text-lg sm:text-xl text-[#1A1816] tracking-tight">
                Context-Aware Destination Recommendation
              </h3>
              <p className="mt-1 text-xs text-[#1A1816]/75 leading-relaxed font-sans">
                Synthesizes origin, duration, budget, style, weather, interests, and live weather/disaster alerts to suggest optimal destinations with conversational follow-up.
              </p>
            </div>

            {/* Inner Showcase: 7 Dimensions + Conversational Assistant */}
            <div className="mt-4 pt-3.5 border-t border-[#1A1816]/10 flex flex-col gap-2.5">
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {['Starting Location', 'Trip Duration', 'Budget Cap', 'Trip Style', 'Preferred Weather', 'Interests', 'Preferences'].map((dim, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 rounded-lg bg-white/80 border border-[#1A1816]/10 text-[#1A1816] font-medium shadow-2xs"
                  >
                    {dim}
                  </span>
                ))}
              </div>

              {/* Conversational Assistant Snippet */}
              <div className="p-2.5 rounded-xl bg-[#FDF0D5]/90 border border-[#C1121F]/20 flex items-start gap-2 shadow-2xs">
                <div className="w-5 h-5 rounded-md bg-[#C1121F] text-white font-black text-[10px] flex items-center justify-center shrink-0">
                  ✦
                </div>
                <div className="flex flex-col text-[11px]">
                  <span className="font-bold text-[#C1121F]">Conversational Assistant</span>
                  <p className="text-[#1A1816]/85 leading-snug font-sans">
                    "Manali was recommended over Shimla because real-time monsoon alerts in Shimla indicate landslides, while Manali has clear skies and 24% lower hotel rates."
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ─── BENTO CARD 2 (SPAN 5): BUDGET ESTIMATOR ─── */}
          <div
            className="lg:col-span-5 rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col justify-between group transition-all duration-300 relative overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.85) 0%, rgba(253, 240, 213, 0.65) 100%)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1.2px solid rgba(193, 18, 31, 0.15)',
              boxShadow: '0 12px 30px -8px rgba(130, 80, 40, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
            }}
          >
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#C1121F]/10 border border-[#C1121F]/20 flex items-center justify-center text-[#C1121F] shadow-xs group-hover:scale-105 transition-transform">
                  <Calculator className="w-4.5 h-4.5" />
                </div>
                <span className="text-[11px] font-mono font-bold text-[#1A1816]/40">02</span>
              </div>

              <h3 className="font-brand font-black text-lg sm:text-xl text-[#1A1816] tracking-tight">
                Predictive Budget Estimator
              </h3>
              <p className="mt-1 text-xs text-[#1A1816]/75 leading-relaxed font-sans">
                Collects trip details to calculate an accurate, itemized per-person budget across all 6 core travel pillars.
              </p>
            </div>

            {/* 6 Category Breakdown Grid */}
            <div className="mt-4 pt-3.5 border-t border-[#1A1816]/10 flex flex-col gap-2">
              <div className="flex items-baseline justify-between">
                <span className="text-[10px] text-[#1A1816]/65 font-mono">ESTIMATED PER-PERSON</span>
                <span className="font-brand font-black text-xl text-[#C1121F]">₹14,500</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10px] font-sans">
                <div className="p-2 rounded-lg bg-white/70 border border-[#1A1816]/10 flex justify-between shadow-2xs">
                  <span className="text-[#1A1816]/75">🚆 Transit</span>
                  <span className="font-bold text-[#1A1816]">₹4,200</span>
                </div>
                <div className="p-2 rounded-lg bg-white/70 border border-[#1A1816]/10 flex justify-between shadow-2xs">
                  <span className="text-[#1A1816]/75">🏨 Stay</span>
                  <span className="font-bold text-[#1A1816]">₹4,500</span>
                </div>
                <div className="p-2 rounded-lg bg-white/70 border border-[#1A1816]/10 flex justify-between shadow-2xs">
                  <span className="text-[#1A1816]/75">🍲 Dining</span>
                  <span className="font-bold text-[#1A1816]">₹2,400</span>
                </div>
                <div className="p-2 rounded-lg bg-white/70 border border-[#1A1816]/10 flex justify-between shadow-2xs">
                  <span className="text-[#1A1816]/75">🚕 Commute</span>
                  <span className="font-bold text-[#1A1816]">₹1,400</span>
                </div>
                <div className="p-2 rounded-lg bg-white/70 border border-[#1A1816]/10 flex justify-between shadow-2xs">
                  <span className="text-[#1A1816]/75">🎿 Activities</span>
                  <span className="font-bold text-[#1A1816]">₹1,200</span>
                </div>
                <div className="p-2 rounded-lg bg-white/70 border border-[#1A1816]/10 flex justify-between shadow-2xs">
                  <span className="text-[#1A1816]/75">🎒 Buffer</span>
                  <span className="font-bold text-[#1A1816]">₹800</span>
                </div>
              </div>
            </div>
          </div>

          {/* ─── BENTO CARD 3 (SPAN 5): ITINERARY BUILDER ─── */}
          <div
            className="lg:col-span-5 rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col justify-between group transition-all duration-300 relative overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.85) 0%, rgba(253, 240, 213, 0.65) 100%)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1.2px solid rgba(193, 18, 31, 0.15)',
              boxShadow: '0 12px 30px -8px rgba(130, 80, 40, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
            }}
          >
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#C1121F]/10 border border-[#C1121F]/20 flex items-center justify-center text-[#C1121F] shadow-xs group-hover:scale-105 transition-transform">
                  <CalendarCheck className="w-4.5 h-4.5" />
                </div>
                <span className="text-[11px] font-mono font-bold text-[#1A1816]/40">03</span>
              </div>

              <h3 className="font-brand font-black text-lg sm:text-xl text-[#1A1816] tracking-tight">
                Day-by-Day Itinerary Builder
              </h3>
              <p className="mt-1 text-xs text-[#1A1816]/75 leading-relaxed font-sans">
                Builds structured daily plans with places, timings, activities, and estimated costs. Generated via AI and fully modifiable.
              </p>
            </div>

            {/* Daily Timeline Rows */}
            <div className="mt-4 pt-3.5 border-t border-[#1A1816]/10 flex flex-col gap-1.5">
              <div className="p-2 rounded-xl bg-white/70 border border-[#1A1816]/10 flex items-center justify-between text-[11px] shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-[#C1121F] text-white font-bold text-[9px] flex items-center justify-center">D1</span>
                  <span className="font-semibold text-[#1A1816]">Old Manali Temple & Riverside Trail</span>
                </div>
                <span className="text-[10px] font-mono text-[#C1121F] font-bold">10:00 AM</span>
              </div>
              <div className="p-2 rounded-xl bg-white/70 border border-[#1A1816]/10 flex items-center justify-between text-[11px] shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-[#C1121F] text-white font-bold text-[9px] flex items-center justify-center">D2</span>
                  <span className="font-semibold text-[#1A1816]">Solang Valley Ridge & Paragliding</span>
                </div>
                <span className="text-[10px] font-mono text-[#C1121F] font-bold">08:30 AM</span>
              </div>
              <div className="p-2 rounded-xl bg-white/70 border border-[#1A1816]/10 flex items-center justify-between text-[11px] shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-[#C1121F] text-white font-bold text-[9px] flex items-center justify-center">D3</span>
                  <span className="font-semibold text-[#1A1816]">Jogini Waterfall Hike & Springs</span>
                </div>
                <span className="text-[10px] font-mono text-[#C1121F] font-bold">09:00 AM</span>
              </div>
            </div>
          </div>

          {/* ─── BENTO CARD 4 (SPAN 7): PUBLIC TRIPS & AI BOOKING AGENT ─── */}
          <div
            className="lg:col-span-7 rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col justify-between group transition-all duration-300 relative overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.85) 0%, rgba(253, 240, 213, 0.65) 100%)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1.2px solid rgba(193, 18, 31, 0.15)',
              boxShadow: '0 12px 30px -8px rgba(130, 80, 40, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
            }}
          >
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-[#C1121F]/10 border border-[#C1121F]/20 flex items-center justify-center text-[#C1121F] shadow-xs group-hover:scale-105 transition-transform">
                    <Users className="w-4.5 h-4.5" />
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-[#C1121F]/10 border border-[#C1121F]/20 flex items-center justify-center text-[#C1121F] shadow-xs group-hover:scale-105 transition-transform">
                    <Bot className="w-4.5 h-4.5" />
                  </div>
                </div>
                <span className="text-[11px] font-mono font-bold text-[#1A1816]/40">04 & 05</span>
              </div>

              <h3 className="font-brand font-black text-lg sm:text-xl text-[#1A1816] tracking-tight">
                Public Trips & FastAPI Autonomous Booking Agent
              </h3>
              <p className="mt-1 text-xs text-[#1A1816]/75 leading-relaxed font-sans">
                Publish open trips to find travel partners with host moderation, while our FastAPI microservice compares hotels, flights, trains, and buses under strict budget caps.
              </p>
            </div>

            {/* Split Compact Showcase */}
            <div className="mt-4 pt-3.5 border-t border-[#1A1816]/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
              
              {/* Trip Pool Showcase */}
              <div className="p-3 rounded-xl bg-[#FDF0D5]/80 border border-[#1A1816]/10 flex flex-col justify-between gap-1.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#C1121F]">
                    PUBLIC TRIP LISTING
                  </span>
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-800 text-[9px] font-semibold border border-emerald-500/20">
                    2 Spots Open
                  </span>
                </div>
                <div>
                  <h4 className="font-bold text-[#1A1816] text-xs">Delhi → Manali Getaway</h4>
                  <p className="text-[10px] text-[#1A1816]/70">4 Days • 2 Travelers Joined • Host Moderated</p>
                </div>
                <div className="pt-1.5 border-t border-[#1A1816]/10 flex justify-between items-center text-[10px]">
                  <span className="text-[#1A1816]/60">Accept / Reject</span>
                  <span className="text-[#C1121F] font-bold">Join Request →</span>
                </div>
              </div>

              {/* Booking Safeguard Showcase */}
              <div className="p-3 rounded-xl bg-[#FDF0D5]/80 border border-[#1A1816]/10 flex flex-col justify-between gap-1.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#C1121F]">
                    FASTAPI AGENT SAFEGUARD
                  </span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                </div>
                <div>
                  <h4 className="font-bold text-[#1A1816] text-xs">Zero-Risk Confirmation</h4>
                  <p className="text-[10px] text-[#1A1816]/75 leading-snug font-sans">
                    Compares hotels & transit. Will <strong>never complete purchase without user confirmation</strong>.
                  </p>
                </div>
                <div className="pt-1.5 border-t border-[#1A1816]/10 flex justify-between items-center text-[10px]">
                  <span className="text-[#1A1816]/60">FastAPI Orchestrator</span>
                  <span className="text-emerald-800 font-bold">Safe & Verified ✓</span>
                </div>
              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  )
}
