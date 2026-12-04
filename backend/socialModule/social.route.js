import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import csrfProtection from "../middlewares/csrfProtection.js";
import validate from "../middlewares/validate.js";
import { getAllPublicTrips, getPublicTripById } from "./social.controller.js";
import rateLimiter from "../middlewares/rateLimiter.js";
import { ipKey, userKey } from "../utils/rateLimiterKeys.js";
import SocialValidator from "../validations/SocialValidator.js";
const { publicTripIdParamsSchema, publicTripsQuerySchema } = SocialValidator;

const router = express.Router();

const ipLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: ipKey, capacity, refillRate }]
});

const userLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: userKey, capacity, refillRate }]
});

router.get(
    "/public-trips",
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(publicTripsQuerySchema, "query"),
    getAllPublicTrips
);

router.get(
    "/public-trip/:tripId",
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(publicTripIdParamsSchema, "params"),
    getPublicTripById
);

export default router;