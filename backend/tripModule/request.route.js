import { Router } from "express";
import { requestTripByCode, requestPublicTrip, getTripRequests, getMyTripRequests, acceptRequest, rejectRequest, cancelRequest } from "./request.controller.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import isAdmin from "../middlewares/isAdmin.js";
import csrfProtection from "../middlewares/csrfProtection.js";
import rateLimiter from "../middlewares/rateLimiter.js";
import { ipKey, userKey } from "../utils/rateLimiterKeys.js";
import validate from "../middlewares/validate.js";
import RequestValidator from "../validations/RequestValidator.js";
const { joinCodeSchema, requestActionSchema, tripIdParamsSchema } = RequestValidator;
const router = Router();

const ipLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: ipKey, capacity, refillRate }]
});

const userLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: userKey, capacity, refillRate }]
});

router.post(
    "/join-code/:tripId",
    ipLimit(10, 0.2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(tripIdParamsSchema, "params"),
    validate(joinCodeSchema),
    requestTripByCode
);
router.post(
    "/join-public/:tripId",
    ipLimit(10, 0.2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(tripIdParamsSchema, "params"),
    requestPublicTrip
);
router.get(
    "/my-requests",
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(60, 2),
    getMyTripRequests
);
router.route("/:tripId")
    .get(
        ipLimit(60, 2),
        csrfProtection,
        authMiddleware,
        userLimit(60, 2),
        validate(tripIdParamsSchema, "params"),
        isAdmin,
        getTripRequests
    )
    .delete(
        ipLimit(10, 0.2),
        csrfProtection,
        authMiddleware,
        userLimit(10, 0.2),
        validate(tripIdParamsSchema, "params"),
        cancelRequest
    );
router.post(
    "/accept/:tripId",
    ipLimit(10, 0.2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(tripIdParamsSchema, "params"),
    validate(requestActionSchema),
    isAdmin,
    acceptRequest
);
router.delete(
    "/reject/:tripId",
    ipLimit(10, 0.2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(tripIdParamsSchema, "params"),
    validate(requestActionSchema),
    isAdmin,
    rejectRequest
);

export default router;