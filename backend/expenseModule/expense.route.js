import { Router } from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import csrfProtection from "../middlewares/csrfProtection.js";
import rateLimiter from "../middlewares/rateLimiter.js";
import validate from "../middlewares/validate.js";
import { ipKey, userKey } from "../utils/rateLimiterKeys.js";
import ExpenseValidator from "../validations/ExpenseValidator.js";
const {
    addExpenseSchema,
    expenseIdParamsSchema,
    settlementIdParamsSchema,
    settlementResponseSchema,
    settlementSchema,
    tripIdParamsSchema,
} = ExpenseValidator;
import {
    addExpense,
    deleteExpense,
    getBalancesEndpoint,
    getMyExpenses,
    getMySettlements,
    getSuggestedSettlements,
    getTripExpenses,
    getTripSettlements,
    getUserBalance,
    requestSettlement,
    respondToSettlement,
} from "./expense.controller.js";

const router = Router();
const ipLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: ipKey, capacity, refillRate }],
});
const userLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: userKey, capacity, refillRate }],
});

const readRoute = (...handlers) => [
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(60, 2),
    ...handlers,
];
const writeRoute = (...handlers) => [
    ipLimit(10, 0.2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    ...handlers,
];

router.post(
    "/add-expense/:tripId",
    ...writeRoute(validate(tripIdParamsSchema, "params"), validate(addExpenseSchema), addExpense)
);
router.get("/get-expenses/:tripId", ...readRoute(validate(tripIdParamsSchema, "params"), getTripExpenses));
router.get("/get-my-expenses/:tripId", ...readRoute(validate(tripIdParamsSchema, "params"), getMyExpenses));
router.get("/get-balances/:tripId", ...readRoute(validate(tripIdParamsSchema, "params"), getBalancesEndpoint));
router.get("/get-my-balance/:tripId", ...readRoute(validate(tripIdParamsSchema, "params"), getUserBalance));
router.get("/get-suggested-settlements/:tripId", ...readRoute(validate(tripIdParamsSchema, "params"), getSuggestedSettlements));
router.get("/get-settlements/:tripId", ...readRoute(validate(tripIdParamsSchema, "params"), getTripSettlements));
router.get("/get-my-settlements/:tripId", ...readRoute(validate(tripIdParamsSchema, "params"), getMySettlements));
router.post(
    "/settle/:tripId",
    ...writeRoute(validate(tripIdParamsSchema, "params"), validate(settlementSchema), requestSettlement)
);
router.post(
    "/settlements/:settlementId/respond",
    ...writeRoute(validate(settlementIdParamsSchema, "params"), validate(settlementResponseSchema), respondToSettlement)
);
router.delete("/delete-expense/:expenseId", ...writeRoute(validate(expenseIdParamsSchema, "params"), deleteExpense));

export default router;