import { callGroqJSON } from "../services/groqService.js";

/**
 * AgentFinancier: Analyzes trip expenses, checks budget feasibility upfront for N days,
 * computes strict Min-to-Planned bounds + Best Recommended choice per category,
 * and breaks down itemized food/travel/activity savings grounded in the itinerary.
 */
export async function estimateAndOptimizeBudget({
    destination = "Barcelona, Spain",
    origin = "London, UK",
    durationDays = 5,
    travelersCount = 2,
    travelStyle = "Mid-Range Comfort",
    targetBudget = 1400,
    currency = "USD",
    existingBreakdown = null,
    itinerarySummary = null
}) {
    const nights = Math.max(1, Number(durationDays) - 1);
    const systemPrompt = `You are AgentFinancier, an expert travel financial advisor and interactive budget optimizer.
Your role:
1. IMMEDIATE FEASIBILITY CHECK: First check if ${targetBudget} ${currency} can genuinely fund a ${durationDays}-day (${nights}-night) trip from ${origin} to ${destination} for ${travelersCount} traveler(s). Compute the hard "minimumPossibleTotal" (cannot go lower safely/realistically). If ${targetBudget} < minimumPossibleTotal, set tripFeasibility.status = "impossible" with clear advice. If ${targetBudget} < recommendedTotal, set "tight". Otherwise "feasible".
2. GRANULAR CATEGORY BOUNDS (MIN POSSIBLE vs BEST RECOMMENDED vs PLANNED):
   - For EVERY expense category, calculate:
     * "baseline": Planned standard cost in ${currency} (must reflect any itinerary costs if provided).
     * "minPossible": Strict absolute minimum possible cost (e.g., if intercity travel planned is 5000, minPossible might be 3000 because no cheaper bus/train exists!). MUST satisfy: 0 <= minPossible <= optimized <= baseline.
     * "optimized": The BEST RECOMMENDED amount between minPossible and baseline that maximizes savings without ruining comfort.
     * "minReason": Exact reason why cost cannot go below minPossible (e.g., "Sleeper/Volvo base fare floor — no cheaper option exists").
     * "recommendedReason": Why the Best Recommended amount is the smartest balance.
3. SMART OPTIMIZATION HACKS: Actionable item-level savings.

Return STRICT JSON ONLY:
{
  "destination": "${destination}",
  "origin": "${origin}",
  "durationDays": ${durationDays},
  "travelersCount": ${travelersCount},
  "currency": "${currency}",
  "targetBudget": ${targetBudget},
  "tripFeasibility": {
    "status": "feasible" | "tight" | "impossible",
    "userBudget": ${targetBudget},
    "minimumPossibleTotal": 1100,
    "recommendedTotal": 1330,
    "plannedTotal": 1650,
    "verdictHeadline": "Clear 1-sentence verdict on whether ${durationDays} days in ${destination} is possible in ${targetBudget} ${currency}",
    "explanation": "Honest explanation referencing minimum stays, transit from ${origin}, food, and entry tickets.",
    "advice": "Clear next step (e.g. increase budget by X or shorten to Y days, or use Best Recommended settings)."
  },
  "estimatedBaselineTotal": 1650,
  "budgetStatus": "Slightly Over Target | Perfectly Aligned | Under Budget | Impossible Budget",
  "potentialSavings": 320,
  "optimizedTotal": 1330,
  "costBreakdown": {
    "accommodation": {
      "name": "Stays & Hotels (${nights} nights)",
      "baseline": 650,
      "minPossible": 360,
      "optimized": 490,
      "minReason": "Clean budget hostel/guesthouse floor for ${nights} nights",
      "recommendedReason": "3-star central boutique hotel cuts daily local cab fares",
      "details": "Central stay near main sights"
    },
    "transportation": {
      "name": "Intercity Travel (${origin} ↔ ${destination})",
      "baseline": 380,
      "minPossible": 240,
      "optimized": 310,
      "minReason": "Lowest available rail/bus fare — no cheaper transit exists",
      "recommendedReason": "Advance-booked express train / budget flight gives best comfort-to-cost",
      "details": "Round-trip transit for ${travelersCount}"
    },
    "foodAndDining": {
      "name": "Food & Native Cuisines (${durationDays} days × 3 meals)",
      "baseline": 350,
      "minPossible": 180,
      "optimized": 260,
      "minReason": "3 simple hygienic local meals/day floor",
      "recommendedReason": "Local street food breakfast + signature native lunch + casual dinner",
      "details": "Breakfast, lunch & dinner across itinerary"
    },
    "activitiesAndTours": {
      "name": "Sightseeing, Entry Tickets & Shows",
      "baseline": 170,
      "minPossible": 90,
      "optimized": 130,
      "minReason": "Core landmark tickets only (skipping paid VIP/optional tours)",
      "recommendedReason": "Combo passes + free sunset spots + must-see tickets",
      "details": "All itinerary stops & attractions"
    },
    "localTransit": {
      "name": "Local Transport (Metro, Autos, Cabs)",
      "baseline": 60,
      "minPossible": 25,
      "optimized": 40,
      "minReason": "Walking + shared local buses/metro only",
      "recommendedReason": "Day transit pass + shared e-rickshaw/auto for clustered routes",
      "details": "Point-to-point itinerary commute"
    },
    "bufferAndMisc": {
      "name": "Emergency Buffer & Misc",
      "baseline": 40,
      "minPossible": 20,
      "optimized": 30,
      "minReason": "Water, lockers & basic medical reserve",
      "recommendedReason": "Safe contingency cushion",
      "details": "Safety reserve"
    }
  },
  "optimizationHacks": [
    {
      "id": "opt-1",
      "category": "Lodging",
      "action": "Stay 10 mins from central landmark in walkable guesthouse",
      "savingsAmount": 160,
      "impact": "Same convenience at lower nightly rate",
      "difficulty": "Easy"
    }
  ],
  "dailySpendingAdvice": {
    "dailyBudgetPerPerson": 85,
    "splurgeDayRecommendation": "Best day for signature dining/show",
    "frugalDayRecommendation": "Day suited for free walks & street food"
  }
}

Ensure minimumPossibleTotal equals the sum of all category minPossible values, recommendedTotal equals the sum of all category optimized values, and plannedTotal equals the sum of all category baseline values.`;

    const userPrompt = `Analyze & optimize budget:
Destination: ${destination}
Origin: ${origin}
Duration: ${durationDays} days (${nights} nights)
Travelers: ${travelersCount}
Travel Style: ${travelStyle}
User's Given Budget: ${targetBudget} ${currency}
${itinerarySummary ? `Actual Itinerary Costs & Items Summary: ${JSON.stringify(itinerarySummary)}` : ""}
${existingBreakdown ? `Current user estimations: ${JSON.stringify(existingBreakdown)}` : ""}`;

    return await callGroqJSON(systemPrompt, userPrompt, 0.5, 2200);
}

/**
 * AgentFinancier Pre-Flight Check:
 * Evaluates whether a given budget is genuinely possible for a user-chosen destination,
 * origin transit, duration, traveler count, and specific season/dates/time of year.
 */
export async function checkTripFeasibility({
    destination,
    origin = "Delhi, India",
    durationDays = 5,
    travelersCount = 2,
    budget = 15000,
    currency = "INR",
    travelTime = "Upcoming Month",
    travelStyle = "Balanced Explorer"
}) {
    const nights = Math.max(1, Number(durationDays) - 1);
    const systemPrompt = `You are AgentFinancier, a strict, realistic travel cost & seasonality auditor.
Evaluate whether ${travelersCount} traveler(s) can ACTUALLY complete a ${durationDays}-day (${nights}-night) trip from ${origin} to ${destination} during "${travelTime}" on a total budget of ${budget} ${currency} (Style: ${travelStyle}).

CRITICAL AUDIT RULES:
1. ACCOUNT FOR THE SPECIFIC TIME/SEASON ("${travelTime}"):
   - Peak holiday/snow/festival/summer seasons (e.g. Dec-Jan in Goa/Manali/Dubai, Holi in Vrindavan, Summer in Europe, Cherry Blossom in Japan) surge hotel & transit prices 1.5x–3x!
   - Off-season/monsoon may lower prices OR cause road/pass closures or bad weather warnings.
2. ACCOUNT FOR ORIGIN-TO-DESTINATION TRANSIT:
   - Include realistic round-trip travel (flights, trains, Volvo buses, or fuel) from ${origin} to ${destination} for ALL ${travelersCount} travelers in ${currency}.
3. ACCOUNT FOR MINIMUM REALISTIC STAYS, 3 MEALS/DAY & LOCAL TRANSIT/TICKETS:
   - Compute realistic minimumRequiredBudget = roundTripTransit + stays + food + localTransitAndActivities.
4. STRICT VERDICT:
   - "impossible" (canMakeTrip: false): If ${budget} < minimumRequiredBudget (impossible without sleeping on streets or skipping transport/meals).
   - "tight" (canMakeTrip: true): If ${budget} >= minimumRequiredBudget AND ${budget} < comfortableBudget (doable only with hostels/street food/public transit).
   - "possible" (canMakeTrip: true): If ${budget} >= comfortableBudget (or well aligned).

Return STRICT JSON ONLY:
{
  "destination": "${destination}",
  "origin": "${origin}",
  "durationDays": ${durationDays},
  "travelersCount": ${travelersCount},
  "travelTime": "${travelTime}",
  "currency": "${currency}",
  "userBudget": ${budget},
  "feasibleStatus": "possible" | "tight" | "impossible",
  "canMakeTrip": true | false,
  "headline": "Clear 1-line verdict mentioning budget, place, and time",
  "seasonAnalysis": {
    "seasonType": "Peak Season | Shoulder Season | Off-Season",
    "weatherSummary": "Expected temperature/weather & any seasonal closures during ${travelTime}",
    "priceImpact": "How ${travelTime} specifically affects hotel & flight/bus prices in ${destination}"
  },
  "minimumRequiredBudget": 24000,
  "comfortableBudget": 36000,
  "costBreakdown": {
    "roundTripTransit": { "amount": 6000, "note": "Realistic round-trip transit from ${origin} for ${travelersCount}" },
    "stays": { "amount": 9000, "note": "${nights} night(s) minimum realistic stay during ${travelTime}" },
    "food": { "amount": 5000, "note": "3 daily meals for ${travelersCount} across ${durationDays} days" },
    "localTransitAndActivities": { "amount": 4000, "note": "Local transport & key entry tickets" }
  },
  "verdictExplanation": "Honest 2-3 sentence explanation of why this budget works or fails for ${destination} in ${travelTime}.",
  "suggestions": [
    "Practical suggestion 1 (e.g. exact budget needed or cost-saving tip)",
    "Practical suggestion 2 (e.g. cheaper dates or fewer days)"
  ],
  "cheaperAlternativeDates": "Best value month/season for ${destination}"
}`;

    const userPrompt = `Audit feasibility:
- Origin: ${origin}
- Destination: ${destination}
- Particular Time / Season / Month: ${travelTime}
- Duration: ${durationDays} days
- Travelers: ${travelersCount}
- Style: ${travelStyle}
- Given Total Budget: ${budget} ${currency}`;

    return await callGroqJSON(systemPrompt, userPrompt, 0.4, 1500);
}
