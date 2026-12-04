import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "../data");
const TRIPS_FILE = path.join(DATA_DIR, "saved_trips.json");

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(TRIPS_FILE)) {
    fs.writeFileSync(TRIPS_FILE, JSON.stringify([], null, 2));
}

function loadTrips() {
    try {
        const content = fs.readFileSync(TRIPS_FILE, "utf-8");
        return JSON.parse(content || "[]");
    } catch {
        return [];
    }
}

function saveTrips(trips) {
    try {
        fs.writeFileSync(TRIPS_FILE, JSON.stringify(trips, null, 2));
    } catch (e) {
        console.error("Failed to save AI trips to disk:", e);
    }
}

let cachedTrips = loadTrips();

export const getAllAiTrips = async (req, res) => {
    try {
        return res.status(200).json({ success: true, data: cachedTrips });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

export const getAiTripById = async (req, res) => {
    try {
        const { id } = req.params;
        const trip = cachedTrips.find((t) => t.id === id);
        if (!trip) {
            return res.status(404).json({ success: false, message: "Trip not found" });
        }
        return res.status(200).json({ success: true, data: trip });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

export const saveAiTrip = async (req, res) => {
    try {
        const body = req.body;
        const newTrip = {
            id: body.id || `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            title: body.title || `${body.durationDays || 3}-Day Trip to ${body.destination || "Dream Destination"}`,
            destination: body.destination || "Custom Destination",
            origin: body.origin || "Home",
            durationDays: Number(body.durationDays) || 3,
            budget: Number(body.budget) || 1000,
            currency: body.currency || "USD",
            travelStyle: body.travelStyle || "Custom",
            travelGroup: body.travelGroup || "Solo",
            interests: body.interests || ["Exploration"],
            createdAt: body.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            itinerary: body.itinerary || {
                options: [
                    {
                        id: "custom-itinerary",
                        title: "My Custom Itinerary",
                        days: []
                    }
                ]
            },
            staysAndTransport: body.staysAndTransport || {
                stays: { luxury: [], midRange: [], budget: [] },
                transports: { originToDestination: [], localMobility: [] }
            },
            packingList: body.packingList || {
                climateReport: null,
                categories: []
            },
            budgetPlan: body.budgetPlan || null,
            hotelBooking: body.hotelBooking || null,
            notes: body.notes || ""
        };

        const existingIndex = cachedTrips.findIndex((t) => t.id === newTrip.id);
        if (existingIndex >= 0) {
            cachedTrips[existingIndex] = {
                ...cachedTrips[existingIndex],
                ...newTrip,
                updatedAt: new Date().toISOString()
            };
        } else {
            cachedTrips.unshift(newTrip);
        }

        saveTrips(cachedTrips);
        return res.status(201).json({ success: true, data: newTrip });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

export const updateAiTrip = async (req, res) => {
    try {
        const { id } = req.params;
        const existingIndex = cachedTrips.findIndex((t) => t.id === id);
        if (existingIndex < 0) {
            return res.status(404).json({ success: false, message: "Trip not found" });
        }

        cachedTrips[existingIndex] = {
            ...cachedTrips[existingIndex],
            ...req.body,
            id,
            updatedAt: new Date().toISOString()
        };

        saveTrips(cachedTrips);
        return res.status(200).json({ success: true, data: cachedTrips[existingIndex] });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

export const deleteAiTrip = async (req, res) => {
    try {
        const { id } = req.params;
        const initialLen = cachedTrips.length;
        cachedTrips = cachedTrips.filter((t) => t.id !== id);

        if (cachedTrips.length === initialLen) {
            return res.status(404).json({ success: false, message: "Trip not found" });
        }

        saveTrips(cachedTrips);
        return res.status(200).json({ success: true, message: "Trip deleted successfully" });
    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};
