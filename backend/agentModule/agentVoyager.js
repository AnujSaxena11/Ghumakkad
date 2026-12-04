import { callGroqJSON } from "../services/groqService.js";

/**
 * Helper: Runs async task factories with bounded concurrency.
 */
async function runWithConcurrency(taskFns, limit = 3) {
    const results = new Array(taskFns.length);
    let nextIndex = 0;

    async function worker() {
        while (nextIndex < taskFns.length) {
            const current = nextIndex++;
            results[current] = await taskFns[current]();
        }
    }

    const workers = Array.from({ length: Math.min(limit, taskFns.length) }, () => worker());
    await Promise.all(workers);
    return results;
}

/**
 * Step 1: Compact blueprint call (metadata, budget check, 8 local cuisines, and outlines for ALL N days).
 */
async function generateBlueprint({
    destination,
    origin,
    targetDays,
    budget,
    currency,
    travelStyle,
    interests,
    travelGroup,
    travelTime
}) {
    const systemPrompt = `You are AgentVoyager. Create a ${targetDays}-day blueprint for ${destination} (from ${origin}) during "${travelTime}".
Rules:
1. budgetFeasibility (${budget} ${currency}, ${targetDays} days, ${travelGroup}, during ${travelTime}): status="impossible" (add refusalMessage, minimumRequiredBudget, advice) | "tight_warning" | "feasible". Factor in ${travelTime} seasonal prices/weather.
2. famousLocalCuisines: 8 authentic dishes (id, name, category, description, estimatedCost in ${currency}, recommendedSpots, dietary).
3. dayOutlines: EXACTLY ${targetDays} items (dayNumber 1..${targetDays}) with unique non-overlapping clusterZone and assignedStops suited for ${travelTime}.
JSON schema:
{"overview":"2 sentences","budgetFeasibility":{"status":"feasible","userBudget":${budget},"totalEstimatedCost":${budget},"minimumRequiredBudget":${Math.round(budget * 0.8)},"analysisMessage":"msg","refusalMessage":null,"advice":"tip"},"famousLocalCuisines":[{"id":"c1","name":"Dish","category":"Lunch","description":"short","estimatedCost":20,"currency":"${currency}","recommendedSpots":"Spot","dietary":"Pure Veg"}],"optionMeta":{"id":"option-balanced","title":"Balanced & Iconic Experience","theme":"Clustered routes & authentic local food","pace":"Active","totalEstimatedCost":${budget}},"dayOutlines":[{"dayNumber":1,"title":"Title","theme":"Theme","clusterZone":"Area","assignedStops":["Stop 1","Stop 2","Stop 3","Stop 4"]}]}`;

    const userPrompt = `${targetDays}-day trip: ${destination} from ${origin} during ${travelTime}, ${travelGroup}, ${budget} ${currency}, ${travelStyle}, interests: ${Array.isArray(interests) ? interests.join(", ") : interests}. Return ALL ${targetDays} dayOutlines.`;

    const blueprint = await callGroqJSON(systemPrompt, userPrompt, 0.6, Math.min(2200, 900 + targetDays * 90));

    const outlineMap = new Map();
    for (const item of blueprint.dayOutlines || []) {
        const num = Number(item.dayNumber);
        if (num >= 1 && num <= targetDays && !outlineMap.has(num)) {
            outlineMap.set(num, item);
        }
    }

    const completeOutlines = [];
    for (let d = 1; d <= targetDays; d++) {
        if (outlineMap.has(d)) {
            completeOutlines.push(outlineMap.get(d));
        } else {
            completeOutlines.push({
                dayNumber: d,
                title: d === targetDays ? "Farewell Highlights & Local Bazaars" : `Day ${d} Cultural Discovery & Scenic Spots`,
                theme: "Neighborhood immersion, local markets, and viewpoints",
                clusterZone: `${destination} Central Heritage Zone`,
                assignedStops: ["Morning Landmark", "Historic Quarter", "Local Bazaar", "Sunset Viewpoint"]
            });
        }
    }

    return { blueprint, completeOutlines };
}

/**
 * Step 2: Generates a complete, full-slot schedule for ONE specific day so it is never abbreviated.
 */
async function generateSingleDay({
    destination,
    currency,
    totalDays,
    dailyBudgetHint,
    travelGroup,
    travelStyle,
    outline
}) {
    const d = outline.dayNumber;

    const systemPrompt = `Generate Day ${d} of ${totalDays} in ${destination} (${currency}, ${travelGroup}, ${travelStyle}, ~${dailyBudgetHint} ${currency}/day).
Rules:
- Timeline 08:00 AM to 09:00 PM+ with Breakfast, Lunch, Dinner + dynamic sightseeing stops (4-8+ stops for quick/clustered places like temples/old towns, or 1-2 for half-day venues) + Night Special ("isNightSpecial":true) after 8:30 PM if applicable.
- Do not add dish recommendations, meal choices, restaurant suggestions, or "mealOptions" to Breakfast, Lunch, or Dinner slots.
- Include explorationTime, travelTimeFromPrev, trafficBuffer, openingHours, and transportToNext (mode, route, estimatedFare, notes). Keep text concise.
Return JSON matching:
{"dayNumber":${d},"title":"Title","theme":"Theme","clusterZone":"Zone","estimatedDailyCost":${dailyBudgetHint},"slots":[{"id":"d${d}-s1","period":"Breakfast","timeRange":"08:00 AM - 09:00 AM","activity":"Breakfast","location":"Area","explorationTime":"1h","travelTimeFromPrev":"0m","trafficBuffer":"None","openingHours":"7AM-11AM","estimatedCost":20,"currency":"${currency}","transportToNext":{"mode":"Walk","route":"5m","estimatedFare":0,"notes":"Direct"},"description":"short","insiderTip":"tip"},{"id":"d${d}-s2","period":"Morning Stop 1","timeRange":"09:15 AM - 10:15 AM","activity":"Stop","location":"Area","explorationTime":"1h","travelTimeFromPrev":"10m","trafficBuffer":"+5m","openingHours":"8AM-6PM","estimatedCost":0,"currency":"${currency}","isNightSpecial":false,"transportToNext":{"mode":"Walk","route":"5m","estimatedFare":0,"notes":"Near"},"description":"short","insiderTip":"tip"}]}`;

    const userPrompt = `Expand Day ${d}: ${JSON.stringify(outline)}`;

    const res = await callGroqJSON(systemPrompt, userPrompt, 0.7, 1800);
    if (res && Array.isArray(res.slots) && res.slots.length > 0) {
        return { ...res, dayNumber: d };
    }
    if (res && Array.isArray(res.days) && res.days[0]?.slots?.length > 0) {
        return { ...res.days[0], dayNumber: d };
    }
    return null;
}

/**
 * AgentVoyager: Crafts realistic, geographically-clustered day-by-day itineraries
 * guaranteeing ALL requested days (1..N) with full slots via blueprint + 1-day-per-call parallel generation.
 */
export async function generateItinerary({
    destination = "Kyoto, Japan",
    origin = "Tokyo",
    days,
    durationDays,
    budget = 1200,
    currency = "USD",
    travelStyle = "Balanced Explorer",
    interests = ["Culture", "Food", "Scenic Photography"],
    travelGroup = "Couple",
    monthOrDates,
    travelTime
}) {
    const targetDays = Math.max(1, Math.min(30, Number(days || durationDays || 4)));
    const numericBudget = Number(budget) || 1200;
    const dailyBudgetHint = Math.max(1, Math.round(numericBudget / targetDays));
    const effectiveTime = travelTime || monthOrDates || "Upcoming Month";

    // Step 1: Blueprint + Metadata + Budget Check + Local Cuisines
    const { blueprint, completeOutlines } = await generateBlueprint({
        destination,
        origin,
        targetDays,
        budget: numericBudget,
        currency,
        travelStyle,
        interests,
        travelGroup,
        travelTime: effectiveTime
    });

    // Step 2: Generate each day independently (never abbreviated!) with concurrency = 3
    const dayTasks = completeOutlines.map((outline) => () =>
        generateSingleDay({
            destination,
            currency,
            totalDays: targetDays,
            dailyBudgetHint,
            travelGroup,
            travelStyle,
            outline
        }).catch((err) => {
            console.warn(`Day ${outline.dayNumber} generation failed:`, err.message);
            return null;
        })
    );

    const dayResults = await runWithConcurrency(dayTasks, 3);
    const dayMap = new Map();

    for (const dayObj of dayResults) {
        if (dayObj && dayObj.dayNumber >= 1 && dayObj.dayNumber <= targetDays && dayObj.slots?.length >= 3) {
            dayMap.set(dayObj.dayNumber, dayObj);
        }
    }

    // Step 3: Repair any missing or under-populated day (< 3 slots)
    const missingOutlines = completeOutlines.filter((o) => !dayMap.has(o.dayNumber));
    if (missingOutlines.length > 0) {
        console.log(`Repairing ${missingOutlines.length} day(s):`, missingOutlines.map((m) => m.dayNumber));
        const repairTasks = missingOutlines.map((outline) => () =>
            generateSingleDay({
                destination,
                currency,
                totalDays: targetDays,
                dailyBudgetHint,
                travelGroup,
                travelStyle,
                outline
            }).catch((err) => {
                console.warn(`Repair failed for day ${outline.dayNumber}:`, err.message);
                return null;
            })
        );

        const repaired = await runWithConcurrency(repairTasks, 2);
        for (const dayObj of repaired) {
            if (dayObj && dayObj.dayNumber >= 1 && dayObj.dayNumber <= targetDays && dayObj.slots?.length > 0) {
                dayMap.set(dayObj.dayNumber, dayObj);
            }
        }
    }

    // Assemble sorted days array strictly matching 1..targetDays
    const finalDays = [];
    for (let d = 1; d <= targetDays; d++) {
        if (dayMap.has(d)) {
            finalDays.push(dayMap.get(d));
        } else {
            const fallbackOutline = completeOutlines[d - 1];
            finalDays.push({
                dayNumber: d,
                title: fallbackOutline.title,
                theme: fallbackOutline.theme,
                clusterZone: fallbackOutline.clusterZone,
                estimatedDailyCost: dailyBudgetHint,
                slots: [
                    {
                        id: `d${d}-s1`,
                        period: "Breakfast",
                        timeRange: "08:00 AM - 09:00 AM",
                        activity: `Local Breakfast in ${destination}`,
                        location: fallbackOutline.clusterZone,
                        explorationTime: "1 hr",
                        travelTimeFromPrev: "0 min",
                        trafficBuffer: "None",
                        openingHours: "07:30 AM - 11:00 AM",
                        estimatedCost: Math.round(dailyBudgetHint * 0.15),
                        currency,
                        description: "Start your day with authentic regional flavors.",
                        insiderTip: "Arrive early for fresh morning specials."
                    },
                    {
                        id: `d${d}-s2`,
                        period: "Morning Exploration",
                        timeRange: "09:30 AM - 01:00 PM",
                        activity: fallbackOutline.assignedStops?.[0] || `Explore ${destination}`,
                        location: fallbackOutline.clusterZone,
                        explorationTime: "3 hrs",
                        travelTimeFromPrev: "15 mins",
                        trafficBuffer: "+10 mins",
                        openingHours: "09:00 AM - 06:00 PM",
                        estimatedCost: Math.round(dailyBudgetHint * 0.25),
                        currency,
                        description: "Guided sightseeing around top neighborhood highlights.",
                        insiderTip: "Wear comfortable walking shoes."
                    },
                    {
                        id: `d${d}-s3`,
                        period: "Lunch",
                        timeRange: "01:00 PM - 02:15 PM",
                        activity: "Regional Lunch Specialty",
                        location: fallbackOutline.clusterZone,
                        explorationTime: "1 hr 15 mins",
                        travelTimeFromPrev: "10 mins",
                        trafficBuffer: "None",
                        openingHours: "12:00 PM - 04:00 PM",
                        estimatedCost: Math.round(dailyBudgetHint * 0.2),
                        currency,
                        description: "Refuel with popular local cuisine.",
                        insiderTip: "Ask locals for the daily house special."
                    },
                    {
                        id: `d${d}-s4`,
                        period: "Afternoon & Evening",
                        timeRange: "02:30 PM - 07:00 PM",
                        activity: fallbackOutline.assignedStops?.[1] || "Local Markets & Sunset Spot",
                        location: fallbackOutline.clusterZone,
                        explorationTime: "4 hrs",
                        travelTimeFromPrev: "15 mins",
                        trafficBuffer: "+15 mins evening buffer",
                        openingHours: "10:00 AM - 08:30 PM",
                        estimatedCost: Math.round(dailyBudgetHint * 0.2),
                        currency,
                        description: "Leisurely afternoon walk, shopping, and sunset views.",
                        insiderTip: "Golden hour starts ~1 hr before sunset."
                    },
                    {
                        id: `d${d}-s5`,
                        period: "Dinner",
                        timeRange: "07:30 PM - 09:00 PM",
                        activity: "Evening Dinner Experience",
                        location: fallbackOutline.clusterZone,
                        explorationTime: "1.5 hrs",
                        travelTimeFromPrev: "10 mins",
                        trafficBuffer: "None",
                        openingHours: "06:30 PM - 11:00 PM",
                        estimatedCost: Math.round(dailyBudgetHint * 0.2),
                        currency,
                        description: "Relaxed dinner featuring signature evening dishes.",
                        insiderTip: "Try a traditional dessert to end the day."
                    }
                ]
            });
        }
    }

    const totalCost = finalDays.reduce((sum, d) => sum + (Number(d.estimatedDailyCost) || 0), 0);
    const optMeta = blueprint.optionMeta || {};

    return {
        destination,
        durationDays: targetDays,
        currency,
        overview: blueprint.overview || `A curated ${targetDays}-day itinerary exploring ${destination}.`,
        budgetFeasibility: blueprint.budgetFeasibility || {
            status: "feasible",
            userBudget: numericBudget,
            totalEstimatedCost: totalCost || numericBudget,
            minimumRequiredBudget: Math.round((totalCost || numericBudget) * 0.8),
            analysisMessage: `Planned across ${targetDays} days in ${currency}.`,
            refusalMessage: null,
            advice: "Use local public transit and cluster nearby sights to optimize both time and budget."
        },
        famousLocalCuisines: blueprint.famousLocalCuisines || [],
        options: [
            {
                id: optMeta.id || "option-balanced",
                title: optMeta.title || "Balanced & Iconic Experience",
                theme: optMeta.theme || "Comprehensive landmarks trail with clustered routes and curated culinary choices",
                pace: optMeta.pace || "Active & Immersive",
                totalEstimatedCost: totalCost || optMeta.totalEstimatedCost || numericBudget,
                days: finalDays
            }
        ]
    };
}
