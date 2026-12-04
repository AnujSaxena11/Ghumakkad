import { callGroqJSON } from "../services/groqService.js";

/**
 * AgentConcierge: Recommends curated accommodations (Luxury, Mid-range, Budget)
 * and comprehensive transport routes (Flights, High-speed Rail, Cabs, Transit).
 */
export async function getStaysAndTransport({
    origin = "New Delhi, India",
    destination = "Goa, India",
    durationDays = 4,
    travelGroup = "Friends (4 people)",
    budget = 1000,
    currency = "USD",
    preferences = "Scenic views, convenient location"
}) {
    const systemPrompt = `You are AgentConcierge, a luxury & smart travel hospitality specialist.
Your mission is to recommend curated accommodations and optimal transit options between ${origin} and ${destination}.

Return JSON strictly adhering to this schema:
{
  "destination": "${destination}",
  "origin": "${origin}",
  "currency": "${currency}",
  "stays": {
    "luxury": [
      {
        "name": "Hotel/Resort Name",
        "type": "5-Star Resort / Boutique Heritage",
        "neighborhood": "Area/District",
        "estimatedPricePerNight": 280,
        "rating": 4.9,
        "reviewCount": "1,850+",
        "features": ["Infinity Pool", "Oceanfront", "Breakfast Included", "Spa"],
        "whyChoose": "Why this luxury pick is exceptional for this trip",
        "bookingAdvice": "Pro tip on room type or booking window"
      }
    ],
    "midRange": [
      {
        "name": "Hotel Name",
        "type": "Boutique Hotel / 4-Star",
        "neighborhood": "Central Neighborhood",
        "estimatedPricePerNight": 110,
        "rating": 4.6,
        "reviewCount": "2,400+",
        "features": ["Rooftop Cafe", "Walk to sights", "Fast Wi-Fi", "Cocktail Bar"],
        "whyChoose": "Best value-for-money comfort in the prime zone",
        "bookingAdvice": "Great for balanced travelers"
      }
    ],
    "budget": [
      {
        "name": "Stay Name",
        "type": "Design Hostel / Cozy Homestay / Guest Villa",
        "neighborhood": "Lively Arts District",
        "estimatedPricePerNight": 40,
        "rating": 4.5,
        "reviewCount": "3,100+",
        "features": ["Private Pods/Rooms", "Social Events", "Co-working Lounge", "Community Kitchen"],
        "whyChoose": "Outstanding atmosphere, spotless cleanliness, big savings",
        "bookingAdvice": "Book private en-suite room for best comfort"
      }
    ]
  },
  "transports": {
    "originToDestination": [
      {
        "mode": "Flight",
        "provider": "Leading Airlines (e.g. Indigo, Air India / Delta, United)",
        "duration": "2h 15m (non-stop)",
        "estimatedCostRange": "$90 - $160 per person",
        "pros": ["Fastest travel time", "Multiple daily departures"],
        "cons": ["Airport security & commute overhead", "Baggage limits"],
        "recommendationScore": 92
      },
      {
        "mode": "High-Speed Rail / Express Train",
        "provider": "Vande Bharat / Tejas / Shinkansen / Eurostar",
        "duration": "6h 30m",
        "estimatedCostRange": "$30 - $65 per person",
        "pros": ["Scenic countryside views", "City center to city center", "Generous luggage"],
        "cons": ["Longer travel time than air"],
        "recommendationScore": 88
      },
      {
        "mode": "Private Cab / Rental Car / Road Trip",
        "provider": "Intercity Taxi / Self-Drive Hertz/Zoomcar",
        "duration": "8h 45m",
        "estimatedCostRange": "$110 - $180 total vehicle",
        "pros": ["Total privacy & flexibility to stop at viewpoints", "Great for groups"],
        "cons": ["Driving fatigue / tolls", "Traffic on peak weekends"],
        "recommendationScore": 79
      }
    ],
    "localMobility": [
      {
        "type": "Metro / Light Rail / Bus",
        "costPerRide": "$1.50 - $3.00",
        "bestFor": "Beating city traffic and navigating central landmarks cheaply",
        "passes": "Day tourist pass available (~$8/day)"
      },
      {
        "type": "Ride-Hailing (Uber / Grab / Ola / Local Taxis)",
        "costPerRide": "$5.00 - $15.00",
        "bestFor": "Late-night returns, airport transfers, and door-to-door comfort",
        "passes": "Card payments & app tracking"
      },
      {
        "type": "Scooter / Bicycle Rentals / Walkability",
        "costPerRide": "$8 - $18/day",
        "bestFor": "Exploring coastal towns, historic alleys, and waterfront promenades",
        "passes": "Helmets and international/valid permit required"
      }
    ]
  }
}

Provide 2 solid options in each stay category (luxury, midRange, budget), and realistic transport details between ${origin} and ${destination}.`;

    const userPrompt = `Provide stay recommendations and transit routes for:
Origin: ${origin}
Destination: ${destination}
Duration: ${durationDays} days
Travelers: ${travelGroup}
Total Target Budget: ${budget} ${currency}
Preferences: ${preferences}`;

    return await callGroqJSON(systemPrompt, userPrompt, 0.7);
}
