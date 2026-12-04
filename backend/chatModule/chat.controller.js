import { Op } from "sequelize";
import { chatMessages, TripMembers, userAuth } from "../config/db.js";
import { getPresenceSnapshot, emitTripChatMessage, emitNotificationToUser } from "../config/socketServer.js";
import {
    getPublicTripInquiryHistory,
    listPublicTripInquiries,
    sendPublicTripInquiry,
} from "./publicTripInquiry.service.js";
import asyncHandler from "../utils/asyncHandler.js";

const verifyTripMember = async (tripId, userId) => {
    return TripMembers.findOne({
        where: { tripId, userId },
    });
};

export const getChatHistory = asyncHandler(async(req, res) => {
    const { tripId } = req.params;
    const recipientId = req.query.recipientId;
    const userId = req.user.id;

    if (!tripId) {
        return res.status(400).json({ message: "Trip ID is required" });
    }

    const member = await verifyTripMember(tripId, userId);
    if (!member) {
        const error = new Error("You are not a member of this trip");
        error.statusCode = 403;
        throw error;
    }

    let where = { tripId };
    if (recipientId) {
        const otherMember = await verifyTripMember(tripId, recipientId);
        if (!otherMember) {
            const error = new Error("Recipient is not a member of this trip");
            error.statusCode = 403;
            throw error;
        }
        where = {
            tripId,
            type: "private",
            [Op.or]: [
                { senderId: userId, recipientId },
                { senderId: recipientId, recipientId: userId },
            ],
        };
    } else {
        where.type = "group";
    }

    const messages = await chatMessages.findAll({
        where,
        order: [["createdAt", "ASC"]],
        include: [
            {
                model: userAuth,
                as: "sender",
                attributes: ["id", "name", "email"],
            },
            {
                model: userAuth,
                as: "recipient",
                attributes: ["id", "name", "email"],
            },
        ],
    });

    const payload = messages.map((message) => {
        const isUnsent = Boolean(
            typeof message.message === "string" &&
            message.message.startsWith("::ghummakad_unsent::")
        );
        return {
            id: message.id,
            tripId: message.tripId,
            senderId: message.senderId,
            recipientId: message.recipientId,
            senderName: message.sender?.name || "Unknown",
            recipientName: message.recipient?.name || null,
            message: isUnsent ? "" : message.message,
            isUnsent,
            type: message.type,
            createdAt: message.createdAt,
        };
    });

    return res.status(200).json(payload);
});

export const sendChatMessage = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
    const { recipientId = null, message } = req.body || {};
    const userId = req.user.id;

    if (!tripId || !message || !String(message).trim()) {
        return res.status(400).json({ message: "Trip ID and message are required" });
    }

    const member = await verifyTripMember(tripId, userId);
    if (!member) {
        const error = new Error("You must join this trip before chatting with the crew");
        error.statusCode = 403;
        throw error;
    }

    let type = "group";
    if (recipientId) {
        const otherMember = await verifyTripMember(tripId, recipientId);
        if (!otherMember) {
            const error = new Error("Recipient is not a joined member of this trip");
            error.statusCode = 403;
            throw error;
        }
        type = "private";
    }

    const created = await chatMessages.create({
        tripId: Number(tripId),
        senderId: userId,
        recipientId: recipientId ? Number(recipientId) : null,
        message: String(message).trim(),
        type,
    });

    const sender = await userAuth.findByPk(userId, { attributes: ["id", "name", "email"] });

    const payload = {
        id: created.id,
        tripId: created.tripId,
        senderId: created.senderId,
        recipientId: created.recipientId,
        senderName: sender?.name || req.user.name || "Explorer",
        message: created.message,
        isUnsent: false,
        type: created.type,
        createdAt: created.createdAt,
    };

    emitTripChatMessage(payload);

    return res.status(201).json({
        success: true,
        message: payload,
    });
});

export const unsendChatMessage = asyncHandler(async (req, res) => {
    const { tripId, messageId } = req.params;
    const userId = req.user.id;

    const member = await verifyTripMember(tripId, userId);
    if (!member) {
        const error = new Error("You are not a member of this trip");
        error.statusCode = 403;
        throw error;
    }

    const existing = await chatMessages.findOne({
        where: { id: messageId, tripId },
    });

    if (!existing) {
        return res.status(404).json({ message: "Message not found" });
    }

    if (Number(existing.senderId) !== Number(userId)) {
        return res.status(403).json({ message: "Forbidden: You can only unsend your own messages" });
    }

    await existing.update({
        message: `::ghummakad_unsent::${new Date().toISOString()}`,
    });

    return res.status(200).json({
        success: true,
        messageId: existing.id,
        isUnsent: true,
    });
});

export const getPublicTripInquiry = asyncHandler(async (req, res) => {
    const result = await getPublicTripInquiryHistory({
        tripId: req.params.tripId,
        userId: req.user.id,
        visitorId: req.params.visitorId,
    });
    return res.status(200).json(result);
});

export const sendPublicTripInquiryMessage = asyncHandler(async (req, res) => {
    const result = await sendPublicTripInquiry({
        tripId: req.params.tripId,
        userId: req.user.id,
        visitorId: req.body.visitorId,
        message: req.body.message,
    });
    const message = {
        id: result.message.id,
        conversationId: result.conversation.id,
        tripId: Number(req.params.tripId),
        visitorId: result.conversation.visitorId,
        adminId: result.conversation.adminId,
        senderId: req.user.id,
        senderName: result.senderName,
        message: result.message.message,
        createdAt: result.message.createdAt,
    };
    emitNotificationToUser(result.recipientId, "publicTripInquiryMessage", message);
    return res.status(201).json({ success: true, message });
});

export const getPublicTripInquiryInbox = asyncHandler(async (req, res) => {
    const conversations = await listPublicTripInquiries({
        tripId: req.params.tripId,
        userId: req.user.id,
    });
    return res.status(200).json({ conversations });
});

export const getPresence = asyncHandler(async (_req, res) => {
    return res.status(200).json(getPresenceSnapshot());
});
