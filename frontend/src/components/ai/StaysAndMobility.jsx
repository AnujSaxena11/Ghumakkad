import React, { useState, useEffect } from 'react';
import {
  Hotel,
  Plane,
  Train,
  Car,
  Bus,
  Sparkles,
  Star,
  Check,
  MapPin,
  Loader2,
  RefreshCw,
  Bot,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  UserCheck,
  BedDouble,
  Printer,
  Trash2,
  SlidersHorizontal
} from 'lucide-react';
import { api } from '../../services/aiApi';
import { DEFAULT_USD_TO_INR, getInrConversionLabel } from '../../utils/currency';

function formatDateInput(dateObj) {
  return dateObj.toISOString().split('T')[0];
}

export default function StaysAndMobility({
  currentTrip,
  currency,
  usdToInr = DEFAULT_USD_TO_INR,
  onTripUpdated
}) {
  const staysAndTransport = currentTrip?.staysAndTransport;
  const stays = staysAndTransport?.stays || { luxury: [], midRange: [], budget: [] };
  const transports = staysAndTransport?.transports || { originToDestination: [], localMobility: [] };

  const [activeTier, setActiveTier] = useState('midRange');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const destination = currentTrip?.destination || 'Your Destination';
  const origin = currentTrip?.origin || 'Home';
  const durationDays = Number(currentTrip?.durationDays) || 4;
  const nights = Math.max(1, durationDays - 1);
  const travelersCount =
    parseInt(String(currentTrip?.travelGroup || '').match(/\d+/)?.[0], 10) ||
    (String(currentTrip?.travelGroup || '').toLowerCase().includes('couple') ? 2 : 1);

  // Default check-in = tomorrow, check-out = check-in + nights
  const defaultCheckIn = new Date(Date.now() + 86400000);
  const defaultCheckOut = new Date(defaultCheckIn.getTime() + nights * 86400000);

  // Autonomous Booking Agent State
  const [agentOpen, setAgentOpen] = useState(true);
  const [checkInDate, setCheckInDate] = useState(formatDateInput(defaultCheckIn));
  const [checkOutDate, setCheckOutDate] = useState(formatDateInput(defaultCheckOut));
  const [maxPricePerNight, setMaxPricePerNight] = useState(
    Math.max(50, Math.round(((Number(currentTrip?.budget) || 15000) * 0.4) / nights))
  );
  const [tierPreference, setTierPreference] = useState('auto');
  const [roomType, setRoomType] = useState('Auto-Select Best Fit');
  const [minRating, setMinRating] = useState(4.2);
  const [breakfastIncluded, setBreakfastIncluded] = useState(true);
  const [freeCancellation, setFreeCancellation] = useState(true);
  const [specialRequests, setSpecialRequests] = useState('');

  // Guest info
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');

  // Match & Booking State
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchResult, setMatchResult] = useState(null);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [bookingsList, setBookingsList] = useState([]);

  // Sync defaults and load existing bookings when trip changes
  useEffect(() => {
    const newNights = Math.max(1, (Number(currentTrip?.durationDays) || 4) - 1);
    setMaxPricePerNight(
      Math.max(50, Math.round(((Number(currentTrip?.budget) || 15000) * 0.4) / newNights))
    );
    const inDate = new Date(Date.now() + 86400000);
    const outDate = new Date(inDate.getTime() + newNights * 86400000);
    setCheckInDate(formatDateInput(inDate));
    setCheckOutDate(formatDateInput(outDate));

    async function loadBookings() {
      try {
        const res = await api.getHotelBookings(currentTrip?.id || null);
        if (res && Array.isArray(res.data)) {
          const relevant = currentTrip?.id
            ? res.data
            : res.data.filter((b) =>
                currentTrip?.destination ? b.destination === currentTrip.destination : true
              );
          setBookingsList(relevant);
        }
      } catch (e) {
        console.warn('Could not load bookings:', e);
      }
    }
    loadBookings();
  }, [currentTrip?.id, currentTrip?.destination, currentTrip?.durationDays, currentTrip?.budget]);

  // Extract itinerary cluster zones so AgentBooker picks central hotels
  const itineraryZones = (currentTrip?.itinerary?.options?.[0]?.days || [])
    .map((d) => d.clusterZone)
    .filter(Boolean);

  // Re-fetch stays & transport
  const handleFetchStaysAndTransport = async () => {
    if (!currentTrip?.destination) {
      alert('Please select or create a trip destination first!');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await api.getStaysAndTransport({
        origin: currentTrip.origin || 'Nearby Major City',
        destination: currentTrip.destination,
        durationDays: currentTrip.durationDays || 4,
        travelGroup: currentTrip.travelGroup || 'Couple',
        budget: currentTrip.budget || 1200,
        currency,
        preferences: currentTrip.travelStyle || 'Balanced Comfort'
      });

      if (res.data) {
        const updatedTrip = {
          ...currentTrip,
          staysAndTransport: res.data
        };
        if (onTripUpdated) onTripUpdated(updatedTrip);
      }
    } catch (err) {
      console.error('Concierge error:', err);
      setError(err.message || 'Failed to fetch accommodation & transit options.');
    } finally {
      setLoading(false);
    }
  };

  // Run Autonomous Room Matcher
  const handleRunAutoMatcher = async (e) => {
    if (e) e.preventDefault();
    if (!currentTrip?.destination) {
      setBookingError('Please create or load a trip first so the agent knows your destination.');
      return;
    }

    setMatchLoading(true);
    setBookingError(null);
    setMatchResult(null);
    setSelectedRoom(null);

    const candidateHotels = [
      ...(stays.midRange || []),
      ...(stays.budget || []),
      ...(stays.luxury || [])
    ];

    try {
      const res = await api.autoMatchHotel({
        destination: currentTrip.destination,
        checkInDate,
        checkOutDate,
        durationDays,
        travelersCount,
        currency,
        maxPricePerNight: Number(maxPricePerNight),
        totalTripBudget: Number(currentTrip.budget) || 15000,
        itineraryZones,
        candidateHotels,
        preferences: {
          tierPreference,
          breakfastIncluded,
          freeCancellation,
          minRating: Number(minRating),
          roomType,
          specialRequests
        }
      });

      if (res.data && res.data.topRecommendation) {
        setMatchResult(res.data);
        setSelectedRoom(res.data.topRecommendation);
      } else {
        throw new Error('Agent could not find matching rooms.');
      }
    } catch (err) {
      console.error('Auto-match error:', err);
      setBookingError(err.message || 'Failed to run autonomous room matcher.');
    } finally {
      setMatchLoading(false);
    }
  };

  // Pre-fill a specific hotel card into the Autonomous Booking Panel
  const handleQuickAutoBookHotel = (hotel) => {
    const rate = Number(hotel.estimatedPricePerNight || hotel.pricePerNight) || Number(maxPricePerNight);
    const taxes = Math.round(rate * nights * 0.12);
    const total = rate * nights + taxes;
    const prebuiltRoom = {
      id: `direct-${Date.now()}`,
      hotelName: hotel.name,
      type: hotel.type || 'Hotel',
      neighborhood: hotel.neighborhood || destination,
      proximityNote: `Selected directly from ${activeTier} recommendations`,
      rating: hotel.rating || 4.6,
      roomName: `${roomType === 'Auto-Select Best Fit' ? 'Deluxe Double Room' : roomType}${breakfastIncluded ? ' + Breakfast' : ''}`,
      bedType: travelersCount > 2 ? '2 Double Beds' : '1 King Bed',
      roomsNeeded: Math.max(1, Math.ceil(travelersCount / 2)),
      pricePerNight: rate,
      taxesAndFees: taxes,
      nightsCount: nights,
      totalStayCost: total * Math.max(1, Math.ceil(travelersCount / 2)),
      budgetFitScore: 95,
      withinBudget: rate <= Number(maxPricePerNight) * 1.15,
      breakfastIncluded,
      cancellationPolicy: freeCancellation ? 'Free cancellation up to 48 hours before check-in' : 'Standard hotel cancellation policy',
      amenities: hotel.features || ['Free Wi-Fi', '24h Check-in'],
      whyAgentSelectedThis: hotel.whyChoose || 'Direct traveler pick aligned with trip location.'
    };

    setAgentOpen(true);
    setMatchResult({
      destination,
      nightsCount: nights,
      roomsNeeded: prebuiltRoom.roomsNeeded,
      currency,
      agentReasoningSteps: [
        `Loaded "${hotel.name}" from curated ${activeTier} stays`,
        `Calculated ${nights} night(s) × ${prebuiltRoom.roomsNeeded} room(s) for ${travelersCount} guest(s)`,
        `Applied ${freeCancellation ? 'Free Cancellation' : 'Standard'} & ${breakfastIncluded ? 'Breakfast Included' : 'Room Only'} rules`,
        `Prepared instant reservation voucher — awaiting guest confirmation`
      ],
      topRecommendation: prebuiltRoom,
      alternativeOptions: []
    });
    setSelectedRoom(prebuiltRoom);
    setBookingError(null);
    window.scrollTo({ top: 150, behavior: 'smooth' });
  };

  // Confirm & Execute Autonomous Reservation
  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedRoom) return;
    if (!guestName.trim() || !guestEmail.trim()) {
      setBookingError('Please enter primary guest name and email to confirm reservation.');
      return;
    }

    setBookingLoading(true);
    setBookingError(null);

    try {
      const res = await api.bookHotel({
        tripId: currentTrip?.id || null,
        destination: currentTrip?.destination || destination,
        checkInDate,
        checkOutDate,
        nightsCount: nights,
        travelersCount,
        currency,
        selectedRoom,
        guest: {
          name: guestName,
          email: guestEmail,
          phone: guestPhone
        },
        preferences: { specialRequests },
        agentReasoningSteps: matchResult?.agentReasoningSteps || []
      });

      if (res.data) {
        setBookingsList((prev) => [res.data, ...prev]);
        setMatchResult(null);
        setSelectedRoom(null);
        if (onTripUpdated && currentTrip) {
          onTripUpdated({ ...currentTrip, hotelBooking: res.data });
        }
      }
    } catch (err) {
      console.error('Booking error:', err);
      setBookingError(err.message || 'Failed to complete hotel reservation.');
    } finally {
      setBookingLoading(false);
    }
  };

  // Cancel an active booking
  const handleCancelBooking = async (bookingId) => {
    try {
      const res = await api.cancelHotelBooking(bookingId);
      if (res.data) {
        setBookingsList((prev) =>
          prev.map((b) => (b.bookingId === bookingId ? res.data : b))
        );
      }
    } catch (err) {
      setBookingError(err.message || 'Could not cancel booking.');
    }
  };

  const getTransportIcon = (mode) => {
    const m = (mode || '').toLowerCase();
    if (m.includes('flight') || m.includes('air')) return <Plane className="w-5 h-5 text-[#C1121F]" />;
    if (m.includes('train') || m.includes('rail')) return <Train className="w-5 h-5 text-rose-500" />;
    if (m.includes('car') || m.includes('cab') || m.includes('road')) return <Car className="w-5 h-5 text-emerald-600" />;
    return <Bus className="w-5 h-5 text-amber-500" />;
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Banner */}
      <div className="glass-panel p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#C1121F]/20 bg-gradient-to-br from-[#FFFFFF] via-[#FAF2E3]/90 to-[#FDF0D5]/80 shadow-lg">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C1121F]/10 border border-[#C1121F]/30 text-[#C1121F] text-xs font-bold uppercase tracking-wider mb-2 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#C1121F]" />
            AgentConcierge & AgentBooker • Stays & Autonomous Booking
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1816] tracking-tight">
            Accommodations, Transit & Auto-Booking
          </h1>
          <p className="text-sm text-[#1A1816]/70 font-medium max-w-xl">
            Curated stays across 3 tiers, transit routes from {origin} to {destination}, and an autonomous room booking agent synced to your itinerary zones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setAgentOpen(!agentOpen)}
            className="btn-secondary text-xs py-2.5 px-4 shadow-xs cursor-pointer"
          >
            <Bot className="w-4 h-4 text-[#C1121F]" />
            <span>{agentOpen ? 'Hide Auto-Booker' : 'Open Auto-Booker'}</span>
          </button>

          <button
            onClick={handleFetchStaysAndTransport}
            disabled={loading || !currentTrip?.destination}
            className="btn-primary text-xs py-2.5 px-4 shadow-md cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing Stays...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>Refresh Stays & Transit</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* SECTION 0: Confirmed & Cancelled Booking Vouchers */}
      {bookingsList.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold text-[#1A1816] flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Your Autonomous Room Reservations ({bookingsList.length})</span>
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {bookingsList.map((b) => (
              <div
                key={b.bookingId}
                className={`glass-panel p-5 sm:p-6 space-y-4 border-2 shadow-md ${
                  b.status === 'CONFIRMED'
                    ? 'border-emerald-400 bg-gradient-to-br from-emerald-50/75 via-white/95 to-pink-50/40'
                    : 'border-rose-300 bg-rose-50/70 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-3 border-b border-black/10 pb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                          b.status === 'CONFIRMED'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {b.status}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#1A1816]/85">
                        {b.bookingId}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#1A1816]">
                      {b.hotel?.hotelName}
                    </h3>
                    <p className="text-xs text-[#C1121F] font-semibold">
                      {b.hotel?.roomName} • {b.hotel?.neighborhood}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] uppercase font-bold text-[#1A1816]/60 block">Total Stay</span>
                    <span className="text-lg font-extrabold text-emerald-700 block">
                      {b.totalAmount} {b.currency}
                    </span>
                    {getInrConversionLabel(b.totalAmount, b.currency, usdToInr) && (
                      <span className="text-[10px] font-bold text-[#C1121F] block">
                        {getInrConversionLabel(b.totalAmount, b.currency, usdToInr)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-white/80 p-3 rounded-2xl border border-pink-100">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#1A1816]/60 block">Check-In</span>
                    <span className="font-bold text-[#1A1816]">{b.checkInDate}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#1A1816]/60 block">Check-Out</span>
                    <span className="font-bold text-[#1A1816]">{b.checkOutDate}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#1A1816]/60 block">Conf. Code</span>
                    <span className="font-mono font-extrabold text-[#C1121F]">{b.confirmationCode}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#1A1816]/60 block">Check-In PIN</span>
                    <span className="font-mono font-extrabold text-[#1A1816]">{b.checkInPin}</span>
                  </div>
                </div>

                <div className="text-xs text-[#1A1816]/85 space-y-1 font-medium">
                  <div>
                    <strong>Guest:</strong> {b.guest?.name} ({b.guest?.email}) • {b.roomsCount} Room(s) / {b.nightsCount} Night(s)
                  </div>
                  <div>
                    <strong>Policy:</strong> {b.hotel?.cancellationPolicy}
                  </div>
                  {b.refundNote && (
                    <div className="text-rose-700 font-bold">{b.refundNote}</div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-black/10">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Voucher</span>
                  </button>

                  {b.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      onClick={() => handleCancelBooking(b.bookingId)}
                      className="text-xs py-1.5 px-3 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold border border-rose-300 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Cancel Reservation</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION A: Autonomous Hotel & Room Booking Agent Control Center */}
      {agentOpen && currentTrip?.destination && (
        <div className="glass-panel p-5 sm:p-8 border-[#C1121F]/30 bg-gradient-to-br from-white/95 via-pink-50/75 to-rose-50/60 shadow-xl space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#C1121F]/15 pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-600 text-white text-[11px] font-bold">
                <Bot className="w-3.5 h-3.5" />
                AgentBooker • Autonomous Room Selection & Reservation
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#1A1816]">
                Let AgentBooker Find & Reserve Your Ideal Room in {destination}
              </h2>
              <p className="text-xs text-[#1A1816]/70 font-medium">
                Agent reads your itinerary sightseeing zones, enforces your per-night budget cap & cancellation rules, shortlists the optimal room, and issues an instant confirmed voucher upon your 1-click approval.
              </p>
            </div>
          </div>

          {/* Step 1: Rule Configuration Form */}
          <form onSubmit={handleRunAutoMatcher} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#1A1816]/85 uppercase flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#C1121F]" /> Check-In Date
                </label>
                <input
                  type="date"
                  value={checkInDate}
                  onChange={(e) => setCheckInDate(e.target.value)}
                  className="w-full text-xs font-semibold"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#1A1816]/85 uppercase flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-rose-500" /> Check-Out Date ({nights}n)
                </label>
                <input
                  type="date"
                  value={checkOutDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="w-full text-xs font-semibold"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#1A1816]/85 uppercase flex items-center gap-1">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" /> Max Rate / Night ({currency})
                </label>
                <input
                  type="number"
                  min="10"
                  value={maxPricePerNight}
                  onChange={(e) => setMaxPricePerNight(e.target.value)}
                  className="w-full text-xs font-bold"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#1A1816]/85 uppercase flex items-center gap-1">
                  <BedDouble className="w-3.5 h-3.5 text-[#C1121F]" /> Room Preference
                </label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="w-full text-xs font-medium cursor-pointer"
                >
                  <option value="Auto-Select Best Fit">Auto-Select Best Fit ({travelersCount} guests)</option>
                  <option value="Deluxe Double / King Room">Deluxe Double / King Room</option>
                  <option value="Twin Bed Room">Twin Bed Room</option>
                  <option value="Family Suite">Family Suite</option>
                  <option value="Private Hostel / Studio">Budget Private Room</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#1A1816]/85 uppercase block">
                  Minimum Hotel Rating
                </label>
                <div className="flex gap-2">
                  {[4.0, 4.2, 4.5].map((r) => (
                    <button
                      type="button"
                      key={r}
                      onClick={() => setMinRating(r)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                        minRating === r
                          ? 'bg-pink-600 text-white border-pink-600 shadow-xs'
                          : 'bg-white text-[#1A1816]/85 border-[#C1121F]/20 hover:bg-[#FAF2E3]'
                      }`}
                    >
                      ⭐ {r}+
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#1A1816]/85 uppercase block">
                  Stay Tier Rule
                </label>
                <select
                  value={tierPreference}
                  onChange={(e) => setTierPreference(e.target.value)}
                  className="w-full text-xs font-medium cursor-pointer"
                >
                  <option value="auto">Auto (Optimal Value Within Cap)</option>
                  <option value="budget">Budget & Hostels</option>
                  <option value="midRange">Mid-Range Boutique</option>
                  <option value="luxury">Luxury & Resorts</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-3 pt-2 md:pt-4">
                <label className="flex items-center gap-2 text-xs font-bold text-[#1A1816] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={breakfastIncluded}
                    onChange={(e) => setBreakfastIncluded(e.target.checked)}
                    className="w-4 h-4 text-[#C1121F] rounded border-[#C1121F]/30"
                  />
                  <span>Breakfast Included</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-[#1A1816] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={freeCancellation}
                    onChange={(e) => setFreeCancellation(e.target.checked)}
                    className="w-4 h-4 text-[#C1121F] rounded border-[#C1121F]/30"
                  />
                  <span>Free Cancellation</span>
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <input
                type="text"
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Optional preferences (e.g., quiet floor, early check-in, parking)..."
                className="w-full sm:flex-1 text-xs"
              />

              <button
                type="submit"
                disabled={matchLoading}
                className="btn-primary text-xs py-2.5 px-6 shadow-md w-full sm:w-auto shrink-0 cursor-pointer"
              >
                {matchLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Agent Matching Rooms...</span>
                  </>
                ) : (
                  <>
                    <Bot className="w-4 h-4" />
                    <span>Run Autonomous Room Matcher</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {bookingError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>{bookingError}</span>
            </div>
          )}

          {/* Step 2: Agent Reasoning + Matched Room + 1-Click Approval */}
          {matchResult && selectedRoom && (
            <div className="space-y-5 pt-4 border-t border-[#C1121F]/20 animate-fadeIn">
              {/* Transparent Agent Reasoning Log */}
              {matchResult.agentReasoningSteps && matchResult.agentReasoningSteps.length > 0 && (
                <div className="p-4 rounded-2xl bg-white/85 border border-[#C1121F]/20 space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#C1121F] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Autonomous Agent Decision Log
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {matchResult.agentReasoningSteps.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-[#1A1816]/85 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Highlighted Active Selection + Guest Confirmation Form */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                {/* Selected Room Details (3 cols) */}
                <div className="lg:col-span-3 p-5 rounded-3xl bg-white border-2 border-[#C1121F]/50 shadow-md space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-pink-600 text-white font-extrabold uppercase">
                          Agent Selected Match • {selectedRoom.budgetFitScore || 95}% Fit
                        </span>
                        <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                          ⭐ {selectedRoom.rating || 4.5}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-[#1A1816]">
                        {selectedRoom.hotelName}
                      </h3>
                      <p className="text-xs font-bold text-[#C1121F]">
                        {selectedRoom.roomName} ({selectedRoom.bedType}) • {selectedRoom.roomsNeeded || 1} Room(s)
                      </p>
                      <p className="text-[11px] text-[#1A1816]/70 font-medium mt-0.5">
                        📍 {selectedRoom.neighborhood} — {selectedRoom.proximityNote}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] uppercase font-bold text-[#1A1816]/60 block">
                        Total ({nights} Nights)
                      </span>
                      <span className="text-xl font-extrabold text-emerald-700 block">
                        {selectedRoom.totalStayCost} {currency}
                      </span>
                      {getInrConversionLabel(selectedRoom.totalStayCost, currency, usdToInr) && (
                        <span className="text-[11px] font-bold text-[#C1121F] block">
                          {getInrConversionLabel(selectedRoom.totalStayCost, currency, usdToInr)}
                        </span>
                      )}
                      <span className="text-[10px] text-[#1A1816]/60 block">
                        (~{selectedRoom.pricePerNight}/night + {selectedRoom.taxesAndFees || 0} tax)
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#1A1816]/85 font-medium leading-relaxed bg-[#FAF2E3]/70 p-3 rounded-xl border border-pink-100">
                    <strong className="text-[#1A1816]">Why AgentBooker chose this:</strong> {selectedRoom.whyAgentSelectedThis}
                  </p>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                      🛡️ {selectedRoom.cancellationPolicy}
                    </span>
                    {(selectedRoom.amenities || []).slice(0, 4).map((am, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-[#FAF2E3] text-[#780000] border border-[#C1121F]/20 font-semibold">
                        ✓ {am}
                      </span>
                    ))}
                  </div>

                  {/* Alternative Swaps */}
                  {matchResult.alternativeOptions && matchResult.alternativeOptions.length > 0 && (
                    <div className="pt-2 border-t border-pink-100 space-y-2">
                      <span className="text-[10px] font-bold uppercase text-[#1A1816]/60 block">
                        Or Switch to Backup Match:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {[matchResult.topRecommendation, ...matchResult.alternativeOptions].map((opt) => {
                          const isCurrent = selectedRoom.id === opt.id;
                          return (
                            <button
                              type="button"
                              key={opt.id}
                              onClick={() => setSelectedRoom(opt)}
                              className={`text-left px-3 py-2 rounded-xl border text-xs transition-all cursor-pointer ${
                                isCurrent
                                  ? 'bg-[#C1121F]/10 border-[#C1121F] font-bold text-[#1A1816]'
                                  : 'bg-white border-[#C1121F]/20 hover:bg-[#FAF2E3] text-[#1A1816]/85'
                              }`}
                            >
                              <div>{opt.hotelName}</div>
                              <div className="text-[10px] text-emerald-700 font-bold">
                                {opt.totalStayCost} {currency} total
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Human-in-the-Loop Guest Approval & Instant Booking Form (2 cols) */}
                <form
                  onSubmit={handleConfirmBooking}
                  className="lg:col-span-2 p-5 rounded-3xl bg-[#FAF2E3]/90 border border-[#C1121F]/30 space-y-3.5 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-5 h-5 text-[#C1121F]" />
                      <h4 className="text-sm font-extrabold text-[#1A1816]">
                        Approve & Confirm Reservation
                      </h4>
                    </div>
                    <p className="text-[11px] text-[#1A1816]/70 font-medium">
                      Enter primary guest details for the hotel check-in voucher:
                    </p>

                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Primary Guest Full Name *"
                        required
                        className="w-full text-xs bg-white"
                      />
                      <input
                        type="email"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        placeholder="Confirmation Email *"
                        required
                        className="w-full text-xs bg-white"
                      />
                      <input
                        type="tel"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        placeholder="Mobile Number (Optional)"
                        className="w-full text-xs bg-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between text-xs font-bold text-[#1A1816] px-1">
                      <span>Pay at Hotel / Hold Total:</span>
                      <span className="text-emerald-700 text-sm">{selectedRoom.totalStayCost} {currency}</span>
                    </div>
                    <button
                      type="submit"
                      disabled={bookingLoading}
                      className="btn-primary w-full py-2.5 text-xs shadow-md cursor-pointer"
                    >
                      {bookingLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Securing Room Reservation...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Confirm & Book Room Now</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-sm shadow-xs font-semibold">
          ⚠️ {error}
        </div>
      )}

      {/* Empty State Prompt */}
      {(!stays.midRange || stays.midRange.length === 0) && !loading && (
        <div className="glass-panel p-8 sm:p-12 text-center space-y-4 border-[#C1121F]/20 bg-white/80">
          <div className="w-14 h-14 rounded-2xl bg-[#C1121F]/10 border border-[#C1121F]/30 flex items-center justify-center mx-auto text-[#C1121F] shadow-sm">
            <Hotel className="w-7 h-7" />
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-[#1A1816]">No Curated Stay Catalog Loaded Yet</h3>
          <p className="text-sm text-[#1A1816]/70 max-w-md mx-auto font-medium">
            Click below to load 3 hotel tiers and transit routes for {destination}, or directly use AgentBooker above!
          </p>
          <button
            onClick={handleFetchStaysAndTransport}
            className="btn-primary text-sm py-2.5 px-6 mx-auto shadow-md"
          >
            <Sparkles className="w-4 h-4" /> Find Stays & Transit Now
          </button>
        </div>
      )}

      {/* SECTION 1: Curated Stays by Tier */}
      {((stays.luxury && stays.luxury.length > 0) ||
        (stays.midRange && stays.midRange.length > 0) ||
        (stays.budget && stays.budget.length > 0)) && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#1A1816] flex items-center gap-2">
                <Hotel className="w-5 h-5 text-[#C1121F]" />
                <span>Recommended Accommodations in {destination}</span>
              </h2>
              <p className="text-xs text-[#1A1816]/60 font-medium">
                Vetted based on traveler reviews, amenities, and location safety
              </p>
            </div>

            {/* Tier Switcher Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#FAF2E3] border border-[#C1121F]/20">
              <button
                onClick={() => setActiveTier('luxury')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTier === 'luxury'
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-sm'
                    : 'text-[#1A1816]/85 hover:text-[#C1121F]'
                }`}
              >
                ✨ Luxury Tier
              </button>
              <button
                onClick={() => setActiveTier('midRange')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTier === 'midRange'
                    ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white shadow-sm'
                    : 'text-[#1A1816]/85 hover:text-[#C1121F]'
                }`}
              >
                🌟 Mid-Range (Boutique)
              </button>
              <button
                onClick={() => setActiveTier('budget')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTier === 'budget'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                    : 'text-[#1A1816]/85 hover:text-[#C1121F]'
                }`}
              >
                🎒 Budget & Hostels
              </button>
            </div>
          </div>

          {/* Cards for Active Tier */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {(stays[activeTier] || []).map((hotel, idx) => (
              <div
                key={idx}
                className="glass-panel p-5 sm:p-6 hover:border-[#C1121F]/50 transition-all flex flex-col justify-between space-y-4 bg-white/80 shadow-xs hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <span className="badge badge-pink text-[10px] mb-1 block w-fit">
                        {hotel.type || 'Hotel'}
                      </span>
                      <h3 className="text-lg sm:text-xl font-bold text-[#1A1816]">
                        {hotel.name}
                      </h3>
                      {hotel.neighborhood && (
                        <div className="flex items-center gap-1 text-xs text-[#C1121F] font-semibold mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#C1121F]" />
                          <span>{hotel.neighborhood}</span>
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[10px] text-[#1A1816]/60 uppercase font-bold">per night</div>
                      <div className="text-lg sm:text-xl font-extrabold text-emerald-700">
                        ~{hotel.estimatedPricePerNight || hotel.pricePerNight} {currency}
                      </div>
                      {getInrConversionLabel(hotel.estimatedPricePerNight || hotel.pricePerNight, currency, usdToInr) && (
                        <div className="text-[10px] font-bold text-[#C1121F]">
                          {getInrConversionLabel(hotel.estimatedPricePerNight || hotel.pricePerNight, currency, usdToInr)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Rating Pill */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-xs font-bold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      <span>{hotel.rating || '4.8'}</span>
                    </div>
                    {hotel.reviewCount && (
                      <span className="text-xs text-[#1A1816]/60 font-medium">
                        ({hotel.reviewCount} verified reviews)
                      </span>
                    )}
                  </div>

                  {/* Amenities / Features */}
                  {hotel.features && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {hotel.features.map((feat, fIdx) => (
                        <span
                          key={fIdx}
                          className="text-[11px] px-2.5 py-0.5 rounded-md bg-[#FAF2E3] border border-[#C1121F]/15 text-[#1A1816] font-medium"
                        >
                          ✓ {feat}
                        </span>
                      ))}
                    </div>
                  )}

                  {hotel.whyChoose && (
                    <p className="text-xs text-[#1A1816]/70 leading-relaxed mb-3 font-medium">
                      <strong className="text-[#1A1816]">Why pick this: </strong>
                      {hotel.whyChoose}
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  {hotel.bookingAdvice && (
                    <div className="p-3 rounded-xl bg-[#FAF2E3] border border-[#C1121F]/20 text-xs text-[#1A1816] font-medium">
                      💡 <strong className="text-[#1A1816]">Booking Advice: </strong> {hotel.bookingAdvice}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleQuickAutoBookHotel(hotel)}
                    className="btn-primary w-full text-xs py-2.5 shadow-sm cursor-pointer"
                  >
                    <Bot className="w-4 h-4" />
                    <span>Auto-Book Room at {hotel.name}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 2: Means of Transport (Long-Distance Transit) */}
      {transports.originToDestination && transports.originToDestination.length > 0 && (
        <div className="space-y-4 sm:space-y-5 pt-2 sm:pt-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#1A1816] flex items-center gap-2">
              <Plane className="w-5 h-5 text-[#C1121F]" />
              <span>Means of Transport: {origin} → {destination}</span>
            </h2>
            <p className="text-xs text-[#1A1816]/60 font-medium">
              Multi-modal comparison of travel time, costs, and convenience
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
            {transports.originToDestination.map((t, idx) => (
              <div
                key={idx}
                className="glass-panel p-5 sm:p-6 hover:border-[#C1121F]/30 transition-all flex flex-col justify-between space-y-4 bg-white/80 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F5E5C9] border border-[#C1121F]/20 flex items-center justify-center">
                      {getTransportIcon(t.mode)}
                    </div>
                    {t.recommendationScore && (
                      <span className="badge badge-emerald text-xs font-bold">
                        {t.recommendationScore}% Fit
                      </span>
                    )}
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-[#1A1816] mb-1">
                    {t.mode}
                  </h3>
                  <div className="text-xs text-[#C1121F] font-semibold mb-3">
                    {t.provider || 'Commercial Carriers'}
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#FAF2E3]/70 border border-[#C1121F]/15 text-xs mb-3">
                    <div>
                      <span className="text-[10px] text-[#1A1816]/60 uppercase font-bold block">Duration</span>
                      <span className="font-bold text-[#1A1816]">{t.duration}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#1A1816]/60 uppercase font-bold block">Est. Cost</span>
                      <span className="font-bold text-emerald-700">{t.estimatedCostRange}</span>
                    </div>
                  </div>

                  {t.pros && (
                    <div className="space-y-1 mb-2">
                      <span className="text-[10px] uppercase font-bold text-emerald-700 block">Advantages</span>
                      {t.pros.map((pro, pIdx) => (
                        <div key={pIdx} className="text-xs text-[#1A1816]/70 font-medium flex items-center gap-1.5">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>{pro}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {t.cons && (
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-rose-700 block">Trade-offs</span>
                      {t.cons.map((con, cIdx) => (
                        <div key={cIdx} className="text-xs text-[#1A1816]/60 font-medium flex items-center gap-1.5">
                          <span className="text-rose-500 font-bold">•</span>
                          <span>{con}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: Local Mobility in Destination */}
      {transports.localMobility && transports.localMobility.length > 0 && (
        <div className="glass-panel p-5 sm:p-7 space-y-4 border-[#C1121F]/20 bg-white/80 shadow-xs">
          <h2 className="text-base sm:text-lg font-bold text-[#1A1816] flex items-center gap-2">
            <Bus className="w-5 h-5 text-emerald-600" />
            <span>Local Getting Around Guide in {destination}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {transports.localMobility.map((loc, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-[#FAF2E3]/60 border border-[#C1121F]/20 space-y-2"
              >
                <div className="font-bold text-[#1A1816] text-sm">
                  {loc.type}
                </div>
                <div className="text-xs text-emerald-700 font-bold">
                  Cost: {loc.costPerRide}
                </div>
                <p className="text-xs text-[#1A1816]/70 leading-relaxed font-medium">
                  {loc.bestFor}
                </p>
                {loc.passes && (
                  <div className="text-[11px] text-[#C1121F] font-semibold pt-1">
                    🎟️ {loc.passes}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
