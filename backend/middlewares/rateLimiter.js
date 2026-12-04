import { redisClient } from "../config/redis.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const luaScriptPath = path.join(__dirname, "../utils/rateLimiter.lua");
const luaScript = fs.readFileSync(luaScriptPath, "utf8");

export const createRateLimiter = (client) => (options = {}) => {
    return async (req, res, next) => {
        if (!client.isReady) {
            return next();
        }

        try {
            const limits = options.limits || [];
            if (limits.length === 0) {
                return next();
            }

            const result = await client.eval(luaScript, {
                keys: limits.map(({ keyGenerator }) => keyGenerator(req)),
                arguments: limits.flatMap(({ capacity, refillRate }) => [
                    String(capacity),
                    String(refillRate),
                ]),
            });
            const allowed = Number(result[0]) === 1;
            const retryAfter = Number(result[1]);

            if (!allowed) {
                res.set("Retry-After", String(retryAfter));
                return res.status(429).json({
                    error: "RATE_LIMITED",
                    message: "Too many requests. Please try again later.",
                    retryAfter,
                });
            }

            return next();
        } catch (error) {
            console.error("Redis rate limiter failed; allowing request:", error);
            return next();
        }
    };
};

const rateLimiter = createRateLimiter(redisClient);

export default rateLimiter;
export { rateLimiter };
