import { discoverDestinations, refineCustomDestination } from "./agentScout.js";
import { generateItinerary } from "./agentVoyager.js";
import { getStaysAndTransport } from "./agentConcierge.js";
import { generateSmartPackingList } from "./agentPacker.js";
import { estimateAndOptimizeBudget, checkTripFeasibility } from "./agentFinancier.js";
import {
    autoMatchAndShortlistRooms,
    executeAutonomousBooking,
    getBookings,
    cancelBooking
} from "./agentBooker.js";
import { callGroqChat } from "../services/groqService.js";

/**
 * Controller: Handles Destination Discovery
 */
export async function handleDiscoverDestinations(req, res) {
    try {
        const result = await discoverDestinations(req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error in discoverDestinations agent:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Handles Natural Language Custom Destination Refinement
 */
export async function handleCustomDestinationScout(req, res) {
    try {
        const result = await refineCustomDestination(req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error in customDestinationScout agent:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Handles Itinerary Generation
 */
export async function handleGenerateItinerary(req, res) {
    try {
        const result = await generateItinerary(req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error in generateItinerary agent:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Handles Stays & Transport
 */
export async function handleStaysAndTransport(req, res) {
    try {
        const result = await getStaysAndTransport(req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error in staysAndTransport agent:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Handles Smart Packing & Weather
 */
export async function handleSmartPacking(req, res) {
    try {
        const result = await generateSmartPackingList(req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error in smartPacking agent:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Handles Budget Estimation & Optimization
 */
export async function handleBudgetOptimization(req, res) {
    try {
        const result = await estimateAndOptimizeBudget(req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error in budgetOptimization agent:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Full Multi-Agent Synthesis (Runs Itinerary, Concierge, Packer & Financier concurrently)
 */
export async function handleFullTripGeneration(req, res) {
    try {
        const {
            destination,
            origin = "Current City",
            durationDays = 4,
            budget = 1200,
            currency = "USD",
            travelStyle = "Balanced Explorer",
            interests = ["Culture", "Food", "Sightseeing"],
            travelGroup = "Solo",
            monthOrDates = "Upcoming Month"
        } = req.body;

        if (!destination) {
            return res.status(400).json({ success: false, message: "Destination is required" });
        }

        console.log(`Starting multi-agent trip generation for ${destination}...`);

        const parsedCount = parseInt(String(travelGroup).match(/\d+/)?.[0], 10) || (travelGroup.includes("Couple") ? 2 : 1);

        // Execute all 4 specialized agents concurrently via Promise.allSettled
        const [itineraryRes, staysRes, packingRes, budgetRes] = await Promise.allSettled([
            generateItinerary({ destination, origin, days: durationDays, budget, currency, travelStyle, interests, travelGroup, monthOrDates }),
            getStaysAndTransport({ origin, destination, durationDays, travelGroup, budget, currency, preferences: travelStyle }),
            generateSmartPackingList({ destination, monthOrDates, durationDays, activities: interests, travelerType: travelGroup }),
            estimateAndOptimizeBudget({ destination, origin, durationDays, travelersCount: parsedCount, travelStyle, targetBudget: budget, currency })
        ]);

        const fullTrip = {
            id: `trip_${Date.now()}`,
            destination,
            origin,
            durationDays: Number(durationDays),
            budget: Number(budget),
            currency,
            travelStyle,
            interests,
            travelGroup,
            createdAt: new Date().toISOString(),
            itinerary: itineraryRes.status === "fulfilled" ? itineraryRes.value : null,
            staysAndTransport: staysRes.status === "fulfilled" ? staysRes.value : null,
            packingList: packingRes.status === "fulfilled" ? packingRes.value : null,
            budgetPlan: budgetRes.status === "fulfilled" ? budgetRes.value : null,
        };

        return res.status(200).json({
            success: true,
            message: "Multi-agent trip compiled successfully",
            data: fullTrip
        });
    } catch (error) {
        console.error("Error in full trip orchestration:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Interactive Conversational Trip Friend
 */
export async function handleAgentChat(req, res) {
    try {
        const { messages = [], tripContext = null } = req.body;

        let systemPrompt = `You are "TripFriend AI", an ultra-savvy, warm, and highly resourceful personal travel co-pilot.
You help travelers with practical questions, secret local dining spots, transit hacks, cultural etiquette, packing questions, or on-the-spot adjustments to their itinerary.
Keep your answers lively, structured, concise, and packed with actionable insider knowledge. Use emojis tastefully.`;

        if (tripContext) {
            systemPrompt += `\n\nCURRENT TRIP CONTEXT:
Destination: ${tripContext.destination || "Not selected yet"}
Origin: ${tripContext.origin || "Unknown"}
Duration: ${tripContext.durationDays || "N/A"} days
Budget: ${tripContext.budget || "Flexible"} ${tripContext.currency || "USD"}
Travel Group: ${tripContext.travelGroup || "Solo"}
Travel Style: ${tripContext.travelStyle || "General"}
Always ground your answers in this traveler's specific trip context when relevant.`;
        }

        const reply = await callGroqChat(messages, systemPrompt, 0.7);
        return res.status(200).json({ success: true, reply });
    } catch (error) {
        console.error("Error in agent chat:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Pre-Flight Seasonal & Budget Feasibility Check for User-Specified Place
 */
export async function handleCheckTripFeasibility(req, res) {
    try {
        if (!req.body?.destination) {
            return res.status(400).json({ success: false, message: "Destination is required" });
        }
        const result = await checkTripFeasibility(req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error in checkTripFeasibility agent:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Autonomous Hotel Room Matcher & Shortlister
 */
export async function handleAutoMatchHotel(req, res) {
    try {
        if (!req.body?.destination) {
            return res.status(400).json({ success: false, message: "Destination is required" });
        }
        const result = await autoMatchAndShortlistRooms(req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error in autoMatchHotel agent:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Autonomous Hotel Reservation Execution
 */
export async function handleBookHotel(req, res) {
    try {
        const result = await executeAutonomousBooking(req.body);
        return res.status(201).json({ success: true, data: result });
    } catch (error) {
        console.error("Error in bookHotel agent:", error);
        return res.status(400).json({ success: false, message: error.message });
    }
}

/**
 * Controller: List Hotel Bookings
 */
export async function handleGetBookings(req, res) {
    try {
        const tripId = req.query?.tripId || null;
        const result = await getBookings(tripId);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error fetching bookings:", error);
        return res.status(500).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Cancel Hotel Booking
 */
export async function handleCancelBooking(req, res) {
    try {
        const result = await cancelBooking(req.body?.bookingId);
        return res.status(200).json({ success: true, data: result });
    } catch (error) {
        console.error("Error cancelling booking:", error);
        return res.status(400).json({ success: false, message: error.message });
    }
}

/**
 * Controller: Provides live USD <-> INR exchange rate with 3-hour cache and safe fallback
 */
let cachedExchangeRate = { usdToInr: 85.0, updatedAt: 0, source: "fallback" };

export async function handleGetExchangeRate(req, res) {
    const THREE_HOURS = 3 * 60 * 60 * 1000;
    if (Date.now() - cachedExchangeRate.updatedAt < THREE_HOURS && cachedExchangeRate.source === "live") {
        return res.status(200).json({ success: true, data: cachedExchangeRate });
    }

    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const response = await fetch("https://open.er-api.com/v6/latest/USD", { signal: controller.signal });
        clearTimeout(timer);

        if (response.ok) {
            const json = await response.json();
            const rate = Number(json?.rates?.INR);
            if (rate > 50 && rate < 150) {
                cachedExchangeRate = {
                    usdToInr: Number(rate.toFixed(2)),
                    inrToUsd: Number((1 / rate).toFixed(6)),
                    updatedAt: Date.now(),
                    source: "live"
                };
                return res.status(200).json({ success: true, data: cachedExchangeRate });
            }
        }
    } catch (err) {
        console.warn("Live exchange rate lookup failed, using fallback rate:", err.message);
    }

    return res.status(200).json({
        success: true,
        data: {
            usdToInr: cachedExchangeRate.usdToInr || 85.0,
            inrToUsd: Number((1 / (cachedExchangeRate.usdToInr || 85.0)).toFixed(6)),
            updatedAt: Date.now(),
            source: cachedExchangeRate.source || "fallback"
        }
    });
}
