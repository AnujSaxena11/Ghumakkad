import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import validate from "../middlewares/validate.js";
import isAdmin from "../middlewares/isAdmin.js";
import csrfProtection from "../middlewares/csrfProtection.js";
import rateLimiter from "../middlewares/rateLimiter.js";
import { ipKey, userKey } from "../utils/rateLimiterKeys.js";
import { createTrip, getTrips, getPublicTrips, getTripById, getTripByCode, updateTrip, leaveTrip, deleteTrip } from "./trip.controller.js";
import TripValidator from "../validations/TripValidator.js";
const { createTripSchema, tripIdParamsSchema, updateTripSchema } = TripValidator;
const router = express.Router();

const ipLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: ipKey, capacity, refillRate }]
});

const userLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: userKey, capacity, refillRate }]
});

router.post(
    "/create-trip",
    ipLimit(10, 0.2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(createTripSchema),
    createTrip
);

router.get(
    "/public",
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(60, 2),
    getPublicTrips
);

router.get(
    "/by-code/:joinCode",
    ipLimit(60, 2),
    authMiddleware,
    userLimit(60, 2),
    getTripByCode
);

router.get(
    "/trips",
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(60, 2),
    getTrips
);

router.route("/trip/:tripId")
    .get(
        ipLimit(60, 2),
        csrfProtection,
        authMiddleware,
        userLimit(60, 2),
        validate(tripIdParamsSchema, "params"),
        getTripById
    )
    .patch(
        ipLimit(10, 0.2),
        csrfProtection,
        authMiddleware,
        userLimit(10, 0.2),
        validate(tripIdParamsSchema, "params"),
        validate(updateTripSchema),
        isAdmin,
        updateTrip
    )
    .delete(
        ipLimit(10, 0.2),
        csrfProtection,
        authMiddleware,
        userLimit(10, 0.2),
        validate(tripIdParamsSchema, "params"),
        isAdmin,
        deleteTrip
    );

router.delete(
    "/leave-trip/:tripId",
    ipLimit(10, 0.2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(tripIdParamsSchema, "params"),
    leaveTrip
);

export default router;