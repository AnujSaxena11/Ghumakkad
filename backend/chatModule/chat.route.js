import { Router } from 'express';
import {
    getChatHistory,
    sendChatMessage,
    unsendChatMessage,
    getPublicTripInquiry,
    getPublicTripInquiryInbox,
    sendPublicTripInquiryMessage,
    getPresence,
} from './chat.controller.js';
import authMiddleware from "../middlewares/authMiddleware.js";
import validate from "../middlewares/validate.js";
import rateLimiter from "../middlewares/rateLimiter.js";
import { ipKey, userKey } from "../utils/rateLimiterKeys.js";
import ChatValidator from "../validations/ChatValidator.js";
const { historyQuerySchema, inquiryParamsSchema, tripIdParamsSchema, publicInquiryMessageSchema } = ChatValidator;
const router = Router();

const ipLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: ipKey, capacity, refillRate }]
});

const userLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: userKey, capacity, refillRate }]
});

router.get('/presence', authMiddleware, ipLimit(120, 2), userLimit(60, 1), getPresence);
router.get('/:tripId/history', authMiddleware, ipLimit(120, 2), userLimit(60, 1), validate(tripIdParamsSchema, "params"), validate(historyQuerySchema, "query"), getChatHistory);
router.post('/:tripId/messages', authMiddleware, ipLimit(120, 2), userLimit(60, 1), validate(tripIdParamsSchema, "params"), sendChatMessage);
router.delete('/:tripId/messages/:messageId', authMiddleware, ipLimit(120, 2), userLimit(60, 1), unsendChatMessage);
router.post('/:tripId/public-inquiries', authMiddleware, ipLimit(120, 2), userLimit(60, 1), validate(tripIdParamsSchema, "params"), validate(publicInquiryMessageSchema, "body"), sendPublicTripInquiryMessage);
router.get('/:tripId/public-inquiries', authMiddleware, ipLimit(120, 2), userLimit(60, 1), validate(tripIdParamsSchema, "params"), getPublicTripInquiryInbox);
router.get('/:tripId/public-inquiries/:visitorId/history', authMiddleware, ipLimit(120, 2), userLimit(60, 1), validate(inquiryParamsSchema, "params"), getPublicTripInquiry);

export default router;
