import crypto from "node:crypto";

function normalizeIp(ip) {
    if (!ip) return "127.0.0.1";
    if (ip.startsWith("::ffff:")) {
        return ip.replace("::ffff:", "");
    }
    return ip;
}

function getClientIp(req) {
    const forwarded = req.headers["x-forwarded-for"];
    if (forwarded) {
        return forwarded.split(",")[0].trim();
    }
    return req.ip || req.socket.remoteAddress || "127.0.0.1";
}

export const ipKey = (req) => {
    const ip = normalizeIp(getClientIp(req));
    const path = req.baseUrl || req.path;
    const ipHash = crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
    return `rl:ip:${ipHash}:${path}`;
};

export const userKey = (req) => {
    const userId = req.user?.id || req.body?.email || req.ip || "anon";
    const path = req.baseUrl || req.path;
    const userHash = crypto.createHash("sha256").update(String(userId)).digest("hex").slice(0, 16);
    return `rl:user:${userHash}:${path}`;
};

export const emailKey = (req) => {
    const email = typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "anon";
    const path = req.baseUrl || req.path;
    const emailHash = crypto.createHash("sha256").update(email).digest("hex").slice(0, 16);
    return `rl:email:${emailHash}:${path}`;
};

export const refreshTokenKey = (req) => {
    const refreshToken = req.cookies?.refreshToken;
    const identifier = typeof refreshToken === "string" && refreshToken
        ? refreshToken
        : getClientIp(req);
    const path = req.baseUrl || req.path;
    const identifierHash = crypto.createHash("sha256").update(identifier).digest("hex").slice(0, 16);
    return `rl:refresh:${identifierHash}:${path}`;
};

export default {
    ipKey,
    emailKey,
    userKey,
    refreshTokenKey,
};
