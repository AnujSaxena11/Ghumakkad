import crypto from "node:crypto";
import { isValidCsrfToken } from "../utils/csrfToken.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function csrfPrevent(req, res, next) {
    if (SAFE_METHODS.has(req.method)) {
        return next();
    }

    // Requests carrying explicit Authorization header are immune to browser cross-site forgery
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
        return next();
    }

    const token = req.headers["x-csrf-token"];
    if (!token || !isValidCsrfToken(token)) {
        return res.status(403).json({ error: "CSRF token missing or invalid" });
    }

    next();
}

export default csrfPrevent;
export { csrfPrevent };
