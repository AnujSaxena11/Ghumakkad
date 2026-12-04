import { callGroqJSON } from "../services/groqService.js";

/**
 * AgentScout: Discovers ideal destinations based on origin, budget, style, season, group, scope, and exclusions.
 */
export async function discoverDestinations({
    currentLocation = "New York, USA",
    budget = 1500,
    currency = "USD",
    durationDays = 5,
    travelStyle = "Balanced",
    travelGroup = "Couple",
    travelersCount = 2,
    tripScope = "both", // "domestic" | "international" | "both"
    includePreviousLocations = true,
    previousDestinations = [],
    seasonOrMonth = "Upcoming Month",
    interests = ["Sightseeing", "Local Food", "Culture", "Relaxation"]
}) {
    const scopeRule =
        tripScope === "domestic"
            ? `CRITICAL SCOPE RULE: Recommend ONLY domestic destinations located inside the traveler's home country (derived from current origin "${currentLocation}"). Under NO circumstances suggest destinations outside their country.`
            : tripScope === "international"
            ? `CRITICAL SCOPE RULE: Recommend ONLY international destinations located outside the traveler's home country (derived from current origin "${currentLocation}"). Under NO circumstances suggest domestic destinations.`
            : `SCOPE RULE: Suggest a balanced mix of domestic options (inside home country of "${currentLocation}") and accessible international options.`;

    const exclusionRule =
        !includePreviousLocations && Array.isArray(previousDestinations) && previousDestinations.length > 0
            ? `PREVIOUS VISITED DESTINATIONS EXCLUSION: The traveler has already visited: ${previousDestinations.join(", ")}. Do NOT recommend any of these places. Suggest fresh and unvisited alternatives.`
            : `The traveler is open to all places (including previously visited places if they fit).`;

    const systemPrompt = `You are AgentScout, an elite geographic intelligence and travel discovery agent.
Your mission is to find the most captivating, realistic, and budget-compatible travel destinations for the traveler.
You must consider travel distance from the traveler's current location, realistic flight/transit expenses, cost of living at the destination, seasonal weather, group dynamics, traveler count, and traveler interests.

${scopeRule}
${exclusionRule}

Return JSON with a "destinations" array containing 4 to 6 top destination recommendations.

Each destination object MUST adhere to this exact JSON schema:
{
  "id": "slug-name",
  "name": "Destination City/Region",
  "country": "Country Name",
  "category": "Beach | Mountain | Heritage | Urban Explorer | Nature | Hidden Gem",
  "tagline": "A catchy, evocative 1-line description",
  "matchScore": 95,
  "heroEmoji": "🏝️",
  "estimatedBudget": {
    "amount": 1200,
    "currency": "${currency}",
    "budgetFit": "Comfortable | Stretch | Great Value",
    "breakdown": "Stays: 40%, Transit: 30%, Daily: 30%"
  },
  "bestTimeToVisit": "Months or Season",
  "weatherSummary": "Typical climate and current season conditions (e.g., 22°C, sunny, breezy)",
  "flightOrTransitEstimate": "e.g., Direct train ~4.5 hrs or 1h flight",
  "whyMatch": "A 2-sentence explanation of why this spot specifically suits their budget, current location, traveler count, and interests",
  "topHighlights": ["Highlight 1", "Highlight 2", "Highlight 3", "Highlight 4"],
  "vibeTags": ["Historic", "Foodie", "Nightlife", "Picturesque"]
}`;

    const userPrompt = `Traveler Request:
- Starting Location (Origin): ${currentLocation}
- Trip Scope: ${tripScope.toUpperCase()} (${tripScope === "domestic" ? "In-Nation only" : tripScope === "international" ? "International only" : "Both domestic & international"})
- Number of Travelers: ${travelersCount} person(s) (${travelGroup || "Group"})
- Target Budget: ${budget} ${currency} (total estimated budget for all ${travelersCount} travelers)
- Trip Duration: ${durationDays} days
- Travel Style: ${travelStyle}
- Planned Timing / Season: ${seasonOrMonth}
- Key Interests: ${Array.isArray(interests) ? interests.join(", ") : interests}
- Exclude Previously Visited Places: ${!includePreviousLocations ? "YES (Exclude: " + (previousDestinations.join(", ") || "None") + ")" : "NO (Can revisit)"}

Please suggest 4-5 diverse, stunning destinations that strictly respect the scope, budget, duration, and traveler count.`;

    return await callGroqJSON(systemPrompt, userPrompt, 0.7);
}

/**
 * AgentScout: Natural language conversational refinement
 * Allows traveler to describe in ANY language (Hindi, Hinglish, English, etc.) what they want.
 * If unclear, asks follow-up questions; if clear, extracts specs and suggests tailored destinations.
 */
export async function refineCustomDestination({
    userQuery,
    currentLocation = "New York, USA",
    durationDays = 5,
    travelersCount = 2,
    budget = 1500,
    currency = "USD",
    tripScope = "both",
    includePreviousLocations = false,
    previousDestinations = [],
    conversationHistory = []
}) {
    const scopeRule =
        tripScope === "domestic"
            ? `Recommend ONLY destinations inside the traveler's home country (inferred from "${currentLocation}").`
            : tripScope === "international"
            ? `Recommend ONLY international destinations outside the traveler's home country (inferred from "${currentLocation}").`
            : `You may recommend either domestic or international destinations.`;

    const exclusionRule =
        !includePreviousLocations && Array.isArray(previousDestinations) && previousDestinations.length > 0
            ? `DO NOT suggest any of these previously visited places: ${previousDestinations.join(", ")}.`
            : ``;

    const systemPrompt = `You are AgentScout AI, a warm, highly empathetic, multilingual travel intelligence specialist.
The traveler is expressing their specific travel desires, preferences, vibe, constraints, or dissatisfaction with default suggestions in their own natural language (often Hindi, Hinglish, English, or mixed languages).

Your task:
1. Understand whatever language the traveler speaks (Hindi, Hinglish, English, etc.).
2. Extract their desired vibe, scenery (hills, snow, beach, jungle, heritage, quiet vs lively), activity types, budget thoughts, and pace.
3. DECIDE:
   - Does their query (and conversation history) have enough specificity to recommend 3 to 4 exceptional, personalized destinations?
     If YES:
       - Set "needsClarification": false.
       - Provide "aiMessage": A warm, encouraging response in the traveler's language (matching their tone/language, e.g., Hinglish if they spoke Hinglish, Hindi if Hindi, English if English).
       - Provide "extractedSpecs": A short bulleted summary of what you understood from their words.
       - Provide "destinations": Array of 3 to 4 hyper-relevant destinations adhering to the standard schema below.
   - Is their query too vague, contradictory, or missing key preferences to make a high-confidence recommendation (e.g., they just said "kuch acchi jagah batao" or "pahad chahiye but didn't say what type")?
     If YES:
       - Set "needsClarification": true.
       - Provide "aiMessage": A polite, conversational reply in the traveler's language acknowledging what you understood, and politely asking for quick clarity.
       - Provide "questions": An array of 2 to 3 smart, specific clarification questions with suggested quick-answer options/chips so they can answer easily.
       - Provide "preliminaryIdeas": 2-3 quick destination ideas that might fit so they have inspiration.

${scopeRule}
${exclusionRule}

Output format MUST be valid JSON adhering strictly to:
{
  "needsClarification": true | false,
  "aiMessage": "Warm conversational response in traveler's language",
  "extractedSpecs": {
    "vibe": "e.g., Peaceful snowy hill station with cozy cafes",
    "budgetNotes": "e.g., Budget-friendly, under 25k for 2 people",
    "scenery": "e.g., Snow-capped mountains, Pine forests",
    "activities": ["Trekking", "Cafe hopping", "Photography"]
  },
  "questions": [
    {
      "id": "q1",
      "question": "Question text in user's language",
      "options": ["Option 1", "Option 2", "Option 3", "Option 4"]
    }
  ],
  "destinations": [
    {
      "id": "slug-id",
      "name": "Destination City/Region",
      "country": "Country",
      "category": "Mountain | Beach | Heritage | Offbeat Gem",
      "tagline": "Evocative 1-liner",
      "matchScore": 96,
      "heroEmoji": "🏔️",
      "estimatedBudget": {
        "amount": 1200,
        "currency": "${currency}",
        "budgetFit": "Comfortable",
        "breakdown": "Stays & Food tailored"
      },
      "bestTimeToVisit": "Best months",
      "weatherSummary": "Climate description",
      "flightOrTransitEstimate": "Distance/Transit from ${currentLocation}",
      "whyMatch": "Why this fulfills their natural language prompt specifically",
      "topHighlights": ["Highlight 1", "Highlight 2", "Highlight 3"],
      "vibeTags": ["Peaceful", "Snow", "Cafes"]
    }
  ]
}`;

    const userPrompt = `Traveler Natural Language Input:
"${userQuery}"

Current Base Context:
- Starting Location: ${currentLocation}
- Duration: ${durationDays} days
- Travelers: ${travelersCount} person(s)
- Target Budget: ${budget} ${currency}
- Scope: ${tripScope}
- Previous Conversation History: ${JSON.stringify(conversationHistory || [])}

Please process this request. Return valid JSON only.`;

    return await callGroqJSON(systemPrompt, userPrompt, 0.7);
}
