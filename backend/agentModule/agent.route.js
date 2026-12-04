import express from "express";
import {
    handleDiscoverDestinations,
    handleCustomDestinationScout,
    handleGenerateItinerary,
    handleStaysAndTransport,
    handleSmartPacking,
    handleBudgetOptimization,
    handleCheckTripFeasibility,
    handleAutoMatchHotel,
    handleBookHotel,
    handleGetBookings,
    handleCancelBooking,
    handleGetExchangeRate,
    handleFullTripGeneration,
    handleAgentChat
} from "./agentOrchestrator.js";

const router = express.Router();

router.post("/discover-destinations", handleDiscoverDestinations);
router.post("/custom-destination-scout", handleCustomDestinationScout);
router.post("/generate-itinerary", handleGenerateItinerary);
router.post("/stays-and-transport", handleStaysAndTransport);
router.post("/smart-packing", handleSmartPacking);
router.post("/optimize-budget", handleBudgetOptimization);
router.post("/check-feasibility", handleCheckTripFeasibility);
router.post("/auto-match-hotel", handleAutoMatchHotel);
router.post("/book-hotel", handleBookHotel);
router.get("/bookings", handleGetBookings);
router.post("/cancel-booking", handleCancelBooking);
router.get("/exchange-rate", handleGetExchangeRate);
router.post("/create-full-trip", handleFullTripGeneration);
router.post("/chat", handleAgentChat);

export default router;
