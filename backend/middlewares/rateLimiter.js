import { redisClient } from "../config/redis.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const luaScriptPath = path.join(__dirname, "../utils/rateLimiter.lua");

let luaScriptSha = null;

const loadScript = async () => {
    try {
        if (!redisClient.isReady) return;
        const script = fs.readFileSync(luaScriptPath, "utf8");
        luaScriptSha = await redisClient.scriptLoad(script);
    } catch {
        // Fallback or redis offline
    }
};

const rateLimiter = (options = {}) => {
    return async (req, res, next) => {
        // If Redis is not connected, fail open gracefully so app keeps running smoothly
        if (!redisClient.isReady) {
            return next();
        }
        try {
            if (!luaScriptSha) {
                await loadScript();
            }
            next();
        } catch {
            next();
        }
    };
};

export default rateLimiter;
export { rateLimiter };
