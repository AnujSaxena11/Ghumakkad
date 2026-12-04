import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import { userAuth, authSession } from "../config/db.js";
 
const LAST_USED_UPDATE_INTERVAL_MS = 5 * 60 * 1000;

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const headerToken = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;
        const token = headerToken || req.cookies?.accessToken || req.cookies?.token;
        if (!token) {
            return res.status(401).json({ error: "Access token is required" });
        }

        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const { userId, sessionId } = decoded;

        if (!sessionId) {
            return res.status(401).json({ error: "Invalid token payload: session ID missing" });
        }

        const session = await authSession.findOne({
            where: {
                id: sessionId,
                userId: userId,
                revoked_at: { [Op.is]: null },
            },
            include: [{ model: userAuth, required: false }],
        });

        if (!session) {
            return res.status(401).json({ error: "Session has been invalidated or expired" });
        }

        if (session.expires_at < new Date()) {
            return res.status(401).json({ error: "Session has expired" });
        }

        const user = session.UserAuth;
        if (!user) {
            return res.status(401).json({ error: "User not found" });
        }

        const now = new Date();
        if (now.getTime() - new Date(session.last_used_at).getTime() >= LAST_USED_UPDATE_INTERVAL_MS) {
            session.last_used_at = now;
            await session.save();
        }

        req.user = user;
        req.sessionId = session.id;
        next();
    } catch (err) {
        if (err.name === "TokenExpiredError") {
            return res.status(401).json({ error: "Token has expired" });
        }
        if (err.name === "JsonWebTokenError") {
            return res.status(401).json({ error: "Invalid token" });
        }
        return res.status(500).json({ error: "Authentication failed" });
    }
};

export default authMiddleware;
export { authMiddleware };
