/**
 * TripFriend AI Multi-Agent API Service
 * Integrated with Ghummakad backend (/api/agent & /api/trips)
 */

const BACKEND_URL = import.meta.env?.VITE_BACKEND_URL || "http://localhost:5000";
const BASE_URL = `${BACKEND_URL}/api`;

async function request(endpoint, options = {}) {
    const token = typeof localStorage !== "undefined" ? localStorage.getItem("ghummakad_token") : null;
    const config = {
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
        ...options,
    };

    try {
        const res = await fetch(`${BASE_URL}${endpoint}`, config);
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.message || data.error || `API error: ${res.status}`);
        }
        return data;
    } catch (err) {
        console.error(`AI API request failed for ${endpoint}:`, err);
        throw err;
    }
}

export const api = {
    // Agent Scout: Discover destinations
    discoverDestinations: (params) =>
        request("/agent/discover-destinations", {
            method: "POST",
            body: JSON.stringify(params),
        }),

    // Agent Scout: Custom Natural Language Destination Refinement
    customDestinationScout: (params) =>
        request("/agent/custom-destination-scout", {
            method: "POST",
            body: JSON.stringify(params),
        }),

    // Agent Voyager: Generate multi-option itinerary
    generateItinerary: (params) =>
        request("/agent/generate-itinerary", {
            method: "POST",
            body: JSON.stringify(params),
        }),

    // Agent Concierge: Stays & Transport
    getStaysAndTransport: (params) =>
        request("/agent/stays-and-transport", {
            method: "POST",
            body: JSON.stringify(params),
        }),

    // Agent Packer: Climate & Smart Packing checklist
    getSmartPackingList: (params) =>
        request("/agent/smart-packing", {
            method: "POST",
            body: JSON.stringify(params),
        }),

    // Agent Financier: Budget estimation & optimization
    optimizeBudget: (params) =>
        request("/agent/optimize-budget", {
            method: "POST",
            body: JSON.stringify(params),
        }),

    // Agent Financier: Pre-flight seasonal & budget feasibility check
    checkTripFeasibility: (params) =>
        request("/agent/check-feasibility", {
            method: "POST",
            body: JSON.stringify(params),
        }),

    // Agent Booker: Autonomous Hotel & Room Booking Engine
    autoMatchHotel: (params) =>
        request("/agent/auto-match-hotel", {
            method: "POST",
            body: JSON.stringify(params),
        }),
    bookHotel: (params) =>
        request("/agent/book-hotel", {
            method: "POST",
            body: JSON.stringify(params),
        }),
    getHotelBookings: (tripId) =>
        request(`/agent/bookings${tripId ? `?tripId=${encodeURIComponent(tripId)}` : ""}`),
    cancelHotelBooking: (bookingId) =>
        request("/agent/cancel-booking", {
            method: "POST",
            body: JSON.stringify({ bookingId }),
        }),

    // Live USD <-> INR exchange rate
    getExchangeRate: () => request("/agent/exchange-rate"),

    // Full Multi-Agent pipeline: Compiles complete trip
    createFullTrip: (params) =>
        request("/agent/create-full-trip", {
            method: "POST",
            body: JSON.stringify(params),
        }),

    // Chat Co-pilot
    chatWithAgent: (messages, tripContext) =>
        request("/agent/chat", {
            method: "POST",
            body: JSON.stringify({ messages, tripContext }),
        }),

    // AI Trips persistence
    getSavedTrips: () => request("/trips"),
    getTripById: (id) => request(`/trips/${id}`),
    saveTrip: (tripData) =>
        request("/trips", {
            method: "POST",
            body: JSON.stringify(tripData),
        }),
    updateTrip: (id, tripData) =>
        request(`/trips/${id}`, {
            method: "PUT",
            body: JSON.stringify(tripData),
        }),
    deleteTrip: (id) =>
        request(`/trips/${id}`, {
            method: "DELETE",
        }),
};
