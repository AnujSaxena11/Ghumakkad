import { callGroqJSON } from "../services/groqService.js";

/**
 * AgentPacker: Smart Packing Assistant considering destination geography, climate & forecast
 */
export async function generateSmartPackingList({
    destination = "Zurich & Interlaken, Switzerland",
    monthOrDates = "May / Spring",
    durationDays = 6,
    activities = ["Mountain Hiking", "Lake Cruise", "City Dining", "Photography"],
    travelerType = "General (Adult)"
}) {
    const systemPrompt = `You are AgentPacker, an elite travel gear and packing intelligence agent.
Your specialty is optimizing luggage according to the specific geography, altitude, predicted weather patterns, and planned activities of the destination.

Analyze the climate of ${destination} during ${monthOrDates} and return JSON following this exact schema:
{
  "destination": "${destination}",
  "climateReport": {
    "season": "Spring / Summer / Autumn / Winter",
    "avgDayTemp": "18°C (64°F)",
    "avgNightTemp": "9°C (48°F)",
    "weatherCondition": "Partly sunny with crisp mountain breeze and occasional showers",
    "rainfallRisk": "Moderate (35% probability)",
    "uvIndex": "High at elevation (UV 7+)",
    "weatherAlertNote": "Temperatures drop rapidly at mountain summits (e.g. Jungfrau/Titlis). Layering is critical."
  },
  "luggageSummary": {
    "recommendedBag": "1 Carry-on (40L) + 1 Daypack (15-20L)",
    "totalItemCount": 32,
    "packEfficiencyScore": "94/100"
  },
  "categories": [
    {
      "categoryName": "Clothing & Layering",
      "icon": "Shirt",
      "advice": "3-layer system: breathable base layer, warm fleece mid-layer, wind/waterproof shell",
      "items": [
        { "id": "c1", "name": "Moisture-wicking T-shirts", "qty": 4, "essential": true, "note": "Merino or synthetic" },
        { "id": "c2", "name": "Breathable Long-Sleeve Shirt", "qty": 2, "essential": true, "note": "For sun & mild chill" },
        { "id": "c3", "name": "Lightweight Fleece / Thermal Mid-layer", "qty": 1, "essential": true, "note": "Critical for mornings/elevations" },
        { "id": "c4", "name": "Packable Windproof & Waterproof Rain Jacket", "qty": 1, "essential": true, "note": "Gore-Tex or DWR coated" },
        { "id": "c5", "name": "Comfortable Trekking Pants", "qty": 2, "essential": true, "note": "Quick-dry with stretch" },
        { "id": "c6", "name": "Smart Casual Jeans / Chinos", "qty": 1, "essential": false, "note": "For city evenings and dining" },
        { "id": "c7", "name": "Broken-in Hiking Shoes / Trail Runners", "qty": 1, "essential": true, "note": "Good traction and water-resistant" },
        { "id": "c8", "name": "Cushioned Wool/Hiking Socks", "qty": 5, "essential": true, "note": "Blister prevention" },
        { "id": "c9", "name": "Underwear & Sleepwear", "qty": 6, "essential": true, "note": "Quick dry" }
      ]
    },
    {
      "categoryName": "Accessories & Weather Gear",
      "icon": "Glasses",
      "advice": "High altitude UV protection and sudden rain defense",
      "items": [
        { "id": "a1", "name": "Polarized Sunglasses (UV400)", "qty": 1, "essential": true, "note": "Protects against glare on snow/water" },
        { "id": "a2", "name": "Compact Wind-Resistant Travel Umbrella", "qty": 1, "essential": true, "note": "Fits easily in daypack" },
        { "id": "a3", "name": "Lightweight Beanie & Neck Gaiter", "qty": 1, "essential": true, "note": "Crucial for summits" },
        { "id": "a4", "name": "Daypack with Rain Cover (15-20L)", "qty": 1, "essential": true, "note": "For daily hikes and city walks" },
        { "id": "a5", "name": "Reusable Insulated Water Bottle", "qty": 1, "essential": true, "note": "Fill up at free alpine fountains" }
      ]
    },
    {
      "categoryName": "Electronics & Power",
      "icon": "Zap",
      "advice": "Confirm local plug socket type and voltage standards",
      "items": [
        { "id": "e1", "name": "Universal Travel Power Adapter (Type C/J compatible)", "qty": 1, "essential": true, "note": "Recessed 3-pin compatibility" },
        { "id": "e2", "name": "High-Capacity Power Bank (10,000 - 20,000 mAh)", "qty": 1, "essential": true, "note": "Cold weather drains phone batteries 2x faster" },
        { "id": "e3", "name": "Multi-head Charging Cables (USB-C & Lightning)", "qty": 2, "essential": true, "note": "Braided durable cords" },
        { "id": "e4", "name": "Noise-Cancelling Headphones", "qty": 1, "essential": false, "note": "For flights and scenic train rides" },
        { "id": "e5", "name": "Waterproof Phone Pouch", "qty": 1, "essential": false, "note": "For boat trips and rainy hikes" }
      ]
    },
    {
      "categoryName": "Toiletries, Skincare & Health",
      "icon": "Sparkles",
      "advice": "High SPF is non-negotiable at elevation; stay within TSA 100ml limits",
      "items": [
        { "id": "t1", "name": "Broad-Spectrum Sunscreen (SPF 50+)", "qty": 1, "essential": true, "note": "Travel size (100ml)" },
        { "id": "t2", "name": "SPF Lip Balm & Intensive Moisturizer", "qty": 1, "essential": true, "note": "Mountain air is very dry" },
        { "id": "t3", "name": "Personal First-Aid & Blister Kit (Compeed)", "qty": 1, "essential": true, "note": "Vital after long walking days" },
        { "id": "t4", "name": "Travel Meds (Pain/Fever, Anti-diarrheal, Altitude/Motion sickness)", "qty": 1, "essential": true, "note": "With original labels" },
        { "id": "t5", "name": "Hydration Electrolyte Powder Packets", "qty": 4, "essential": true, "note": "Prevents altitude fatigue" }
      ]
    },
    {
      "categoryName": "Documents & Financials",
      "icon": "CreditCard",
      "advice": "Keep physical backups of digital reservations and multi-currency card",
      "items": [
        { "id": "d1", "name": "Passport / National ID & Visa Copy", "qty": 1, "essential": true, "note": "Valid for at least 6 months" },
        { "id": "d2", "name": "Zero-Forex-Fee Credit/Debit Cards", "qty": 2, "essential": true, "note": "Carry two separate bank cards" },
        { "id": "d3", "name": "Travel Insurance Policy Certificate", "qty": 1, "essential": true, "note": "Must cover medical & mountain sports" },
        { "id": "d4", "name": "Emergency Local Cash (Small denominations)", "qty": 1, "essential": true, "note": "For mountain huts & lockers" }
      ]
    }
  ]
}

Adjust the items, climate numbers, and specific gear appropriately for ${destination} in ${monthOrDates} for ${durationDays} days.`;

    const userPrompt = `Generate a smart packing checklist for:
Destination: ${destination}
Timing: ${monthOrDates}
Duration: ${durationDays} days
Activities: ${Array.isArray(activities) ? activities.join(", ") : activities}
Traveler: ${travelerType}`;

    return await callGroqJSON(systemPrompt, userPrompt, 0.7);
}
