import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { callGroqJSON } from "../services/groqService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "../data");
const BOOKINGS_FILE = path.join(DATA_DIR, "bookings.json");

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(BOOKINGS_FILE)) {
    fs.writeFileSync(BOOKINGS_FILE, JSON.stringify([], null, 2));
}

function loadBookings() {
    try {
        const content = fs.readFileSync(BOOKINGS_FILE, "utf-8");
        return JSON.parse(content || "[]");
    } catch {
        return [];
    }
}

function saveBookings(bookings) {
    try {
        fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(bookings, null, 2));
    } catch (e) {
        console.error("Failed to save bookings to disk:", e);
    }
}

/**
 * AgentBooker Step 1: Autonomously analyzes trip itinerary zones, dates, traveler count,
 * stay budget ceiling, and user booking rules to shortlist & rank specific rooms ready for 1-click booking.
 */
export async function autoMatchAndShortlistRooms({
    destination = "Goa, India",
    checkInDate,
    checkOutDate,
    durationDays = 4,
    travelersCount = 2,
    currency = "INR",
    maxPricePerNight,
    totalTripBudget = 25000,
    itineraryZones = [],
    candidateHotels = [],
    preferences = {}
}) {
    const nights = Math.max(1, Number(durationDays) - 1);
    const derivedMaxPerNight =
        Number(maxPricePerNight) > 0
            ? Number(maxPricePerNight)
            : Math.max(20, Math.round((Number(totalTripBudget) * 0.4) / nights));

    const {
        tierPreference = "auto",
        breakfastIncluded = true,
        freeCancellation = true,
        minRating = 4.2,
        roomType = "Auto-Select Best Fit",
        specialRequests = ""
    } = preferences;

    const zonesText =
        Array.isArray(itineraryZones) && itineraryZones.length > 0
            ? itineraryZones.join(" | ")
            : `Central ${destination}`;

    const candidatesSnippet =
        Array.isArray(candidateHotels) && candidateHotels.length > 0
            ? JSON.stringify(
                  candidateHotels.slice(0, 6).map((h) => ({
                      name: h.name,
                      type: h.type,
                      neighborhood: h.neighborhood,
                      price: h.estimatedPricePerNight || h.pricePerNight,
                      rating: h.rating
                  }))
              )
            : "None provided — select top realistic verified properties in central zones.";

    const systemPrompt = `You are AgentBooker, an autonomous hotel & room booking intelligence agent.
Your job is to evaluate traveler constraints, itinerary sightseeing zones, stay budget ceiling, and preferences, then select the #1 optimal hotel room + 2 alternatives ready for instant reservation.

CONSTRAINTS:
- Destination: ${destination}
- Stay: ${nights} night(s) (${checkInDate || "Flexible"} to ${checkOutDate || "Flexible"})
- Travelers: ${travelersCount} person(s) (calculate roomsNeeded cleanly: 1 room per 2 adults unless Family Suite)
- Max Per-Night Ceiling: ~${derivedMaxPerNight} ${currency}/night
- Preferred Tier: ${tierPreference}
- Min Rating: ${minRating}+
- Breakfast Required: ${breakfastIncluded ? "YES" : "Optional"}
- Free Cancellation Required: ${freeCancellation ? "YES" : "Optional"}
- Preferred Room Type: ${roomType}
- Itinerary Sightseeing Zones (prioritize central proximity to cut transit): ${zonesText}
- Candidate Hotels Already Suggested: ${candidatesSnippet}
${specialRequests ? `- Special Requests: ${specialRequests}` : ""}

Return STRICT JSON ONLY:
{
  "destination": "${destination}",
  "nightsCount": ${nights},
  "roomsNeeded": 1,
  "maxPerNightTarget": ${derivedMaxPerNight},
  "currency": "${currency}",
  "agentReasoningSteps": [
    "Analyzed itinerary clusters (${zonesText.slice(0, 60)}) to minimize daily transit",
    "Applied budget cap of ${derivedMaxPerNight} ${currency}/night across ${nights} nights",
    "Verified rating >= ${minRating} and ${freeCancellation ? "free cancellation policy" : "flexible rate"}",
    "Selected optimal room inventory matching ${travelersCount} traveler(s)"
  ],
  "topRecommendation": {
    "id": "room-top-1",
    "hotelName": "Exact Hotel Name",
    "type": "Boutique Hotel / Heritage Stay / Resort",
    "neighborhood": "Neighborhood / Street",
    "proximityNote": "e.g., 8 mins from Day 1 & Day 2 main cluster",
    "rating": 4.6,
    "roomName": "Specific Room Title (e.g. Deluxe King Room with Breakfast)",
    "bedType": "1 King Bed or 2 Twin Beds",
    "roomsNeeded": 1,
    "pricePerNight": 3200,
    "taxesAndFees": 480,
    "nightsCount": ${nights},
    "totalStayCost": 10080,
    "budgetFitScore": 96,
    "withinBudget": true,
    "breakfastIncluded": true,
    "cancellationPolicy": "Free cancellation until 48 hours before check-in",
    "amenities": ["Free Wi-Fi", "Breakfast Included", "24h Check-in", "AC"],
    "whyAgentSelectedThis": "2-sentence rationale explaining proximity, cost fit, and amenity match."
  },
  "alternativeOptions": [
    {
      "id": "room-alt-1",
      "hotelName": "Backup Hotel 1",
      "type": "Category",
      "neighborhood": "Area",
      "proximityNote": "Distance to sights",
      "rating": 4.4,
      "roomName": "Room Title",
      "bedType": "Bed config",
      "roomsNeeded": 1,
      "pricePerNight": 2500,
      "taxesAndFees": 350,
      "nightsCount": ${nights},
      "totalStayCost": 7850,
      "budgetFitScore": 91,
      "withinBudget": true,
      "breakfastIncluded": true,
      "cancellationPolicy": "Free cancellation until 24h before check-in",
      "amenities": ["Wi-Fi", "Breakfast", "Parking"],
      "whyAgentSelectedThis": "Great value backup closer to budget cap."
    }
  ]
}`;

    const userPrompt = `Find and rank the best specific hotel & room matches for ${travelersCount} guest(s) in ${destination} for ${nights} nights within ~${derivedMaxPerNight} ${currency}/night.`;

    return await callGroqJSON(systemPrompt, userPrompt, 0.5, 2000);
}

/**
 * AgentBooker Step 2: Executes & persists a confirmed hotel/room reservation
 * once the traveler approves the room & guest details.
 */
export async function executeAutonomousBooking({
    tripId = null,
    destination,
    checkInDate,
    checkOutDate,
    nightsCount = 3,
    travelersCount = 2,
    currency = "INR",
    selectedRoom,
    guest = {},
    preferences = {},
    agentReasoningSteps = []
}) {
    if (!selectedRoom || !selectedRoom.hotelName) {
        throw new Error("A selected hotel room is required to complete booking.");
    }
    if (!guest.name || !guest.email) {
        throw new Error("Guest full name and email are required for reservation confirmation.");
    }

    const bookings = loadBookings();
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const bookingId = `BK-TA-${randomSuffix}`;
    const confirmationCode = `CNF-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;
    const checkInPin = String(Math.floor(1000 + Math.random() * 9000));

    const roomsCount = Number(selectedRoom.roomsNeeded) || 1;
    const nights = Math.max(1, Number(nightsCount) || Number(selectedRoom.nightsCount) || 1);
    const totalAmount =
        Number(selectedRoom.totalStayCost) ||
        (Number(selectedRoom.pricePerNight) * nights * roomsCount + (Number(selectedRoom.taxesAndFees) || 0));

    const newBooking = {
        bookingId,
        confirmationCode,
        checkInPin,
        tripId,
        destination: destination || "Destination",
        status: "CONFIRMED",
        bookedBy: "AgentBooker Autonomous Reservation Engine",
        bookedAt: new Date().toISOString(),
        checkInDate: checkInDate || "Flexible Check-in",
        checkOutDate: checkOutDate || "Flexible Check-out",
        nightsCount: nights,
        roomsCount,
        travelersCount: Number(travelersCount) || 2,
        currency,
        totalAmount,
        paymentMode: "Pay at Hotel / Zero-Fee Hold Confirmation",
        guest: {
            name: guest.name.trim(),
            email: guest.email.trim(),
            phone: (guest.phone || "").trim(),
            specialRequests: (preferences.specialRequests || "").trim()
        },
        hotel: {
            hotelName: selectedRoom.hotelName,
            type: selectedRoom.type || "Hotel",
            neighborhood: selectedRoom.neighborhood || "",
            proximityNote: selectedRoom.proximityNote || "",
            roomName: selectedRoom.roomName || "Standard Room",
            bedType: selectedRoom.bedType || "Double Bed",
            pricePerNight: selectedRoom.pricePerNight,
            taxesAndFees: selectedRoom.taxesAndFees || 0,
            breakfastIncluded: Boolean(selectedRoom.breakfastIncluded),
            cancellationPolicy: selectedRoom.cancellationPolicy || "Free cancellation up to 48 hours prior",
            amenities: selectedRoom.amenities || []
        },
        agentReasoningSteps
    };

    bookings.unshift(newBooking);
    saveBookings(bookings);
    return newBooking;
}

/**
 * Lists bookings, optionally filtered by tripId.
 */
export async function getBookings(tripId = null) {
    const bookings = loadBookings();
    if (tripId) {
        return bookings.filter((b) => b.tripId === tripId);
    }
    return bookings;
}

/**
 * Cancels an existing booking by bookingId.
 */
export async function cancelBooking(bookingId) {
    if (!bookingId) {
        throw new Error("bookingId is required");
    }
    const bookings = loadBookings();
    const index = bookings.findIndex((b) => b.bookingId === bookingId);
    if (index < 0) {
        throw new Error("Booking not found");
    }

    bookings[index] = {
        ...bookings[index],
        status: "CANCELLED",
        cancelledAt: new Date().toISOString(),
        refundNote: "Cancelled cleanly within policy — zero cancellation penalty applied."
    };

    saveBookings(bookings);
    return bookings[index];
}
