import Groq from "groq-sdk";
import "dotenv/config";

let groqClient = null;

export function getGroqClient() {
    if (!groqClient) {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            throw new Error("GROQ_API_KEY is not defined in environment variables");
        }
        groqClient = new Groq({ apiKey, timeout: 45000, maxRetries: 0 });
    }
    return groqClient;
}

const DEFAULT_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const FALLBACK_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseRetryDelayMs(message = "") {
    const match = message.match(/try again in\s+(\d+(?:\.\d+)?)\s*s/i);
    if (match) {
        return Math.min(20000, Math.ceil(parseFloat(match[1]) * 1000) + 300);
    }
    return 4000;
}

/**
 * Executes a structured JSON prompt with automatic fallback models,
 * low reasoning effort for speed/TPM efficiency, and 429 rate-limit backoff.
 */
export async function callGroqJSON(systemPrompt, userPrompt, temperature = 0.7, maxTokens = undefined) {
    const client = getGroqClient();
    const modelsToTry = [DEFAULT_MODEL, ...FALLBACK_MODELS.filter((m) => m !== DEFAULT_MODEL)];

    let lastError = null;

    for (let attempt = 0; attempt < 2; attempt++) {
        for (const model of modelsToTry) {
            try {
                const payload = {
                    model,
                    messages: [
                        { role: "system", content: `${systemPrompt}\nReturn valid JSON only.` },
                        { role: "user", content: userPrompt }
                    ],
                    temperature,
                    response_format: { type: "json_object" }
                };

                if (model.includes("gpt-oss")) {
                    payload.reasoning_effort = "low";
                }
                if (maxTokens) {
                    payload.max_tokens = maxTokens;
                }

                const completion = await client.chat.completions.create(payload);

                const content = completion.choices[0]?.message?.content?.trim();
                if (!content) {
                    throw new Error("Empty response from Groq");
                }

                const cleaned = content.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/```$/, "").trim();
                return JSON.parse(cleaned);
            } catch (err) {
                console.warn(`Groq model ${model} failed:`, err.message);
                lastError = err;

                // If rate limited (429), pause briefly before retrying next model/attempt
                if (err.status === 429) {
                    const waitMs = parseRetryDelayMs(err.message);
                    if (attempt === 0 && waitMs <= 15000) {
                        await sleep(waitMs);
                    }
                }
            }
        }
    }

    throw new Error(`All Groq models failed: ${lastError ? lastError.message : "Unknown error"}`);
}

/**
 * Executes a conversational chat stream or string response
 */
export async function callGroqChat(messages, systemPrompt = "You are a warm, witty, and deeply knowledgeable AI Travel Companion.", temperature = 0.7) {
    const client = getGroqClient();
    const modelsToTry = [DEFAULT_MODEL, ...FALLBACK_MODELS.filter((m) => m !== DEFAULT_MODEL)];

    let lastError = null;
    for (const model of modelsToTry) {
        try {
            const fullMessages = [
                { role: "system", content: systemPrompt },
                ...messages
            ];

            const payload = {
                model,
                messages: fullMessages,
                temperature
            };
            if (model.includes("gpt-oss")) {
                payload.reasoning_effort = "low";
            }

            const completion = await client.chat.completions.create(payload);

            return completion.choices[0]?.message?.content || "";
        } catch (err) {
            console.warn(`Groq chat model ${model} failed:`, err.message);
            lastError = err;
        }
    }

    throw new Error(`All Groq chat models failed: ${lastError ? lastError.message : "Unknown error"}`);
}
