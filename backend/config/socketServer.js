import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { readFileSync } from "node:fs";
import { Op } from "sequelize";
import { authSession, chatMessages, sequelize, TripMembers, userAuth } from "./db.js";
import { redisClient } from "./redis.js";
import { sendPublicTripInquiry } from "../chatModule/publicTripInquiry.service.js";
import ChatValidator from "../validations/ChatValidator.js";
const {
  groupMessageSchema,
  privateMessageSchema,
  publicInquiryMessageSchema,
  tripSocketPayloadSchema,
} = ChatValidator;

const accessSecret = process.env.ACCESS_TOKEN_SECRET;
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
const rateLimiterScript = readFileSync(new URL("../utils/rateLimiter.lua", import.meta.url), "utf8");
const messageLimit = { capacity: 10, refillRate: 0.5 };

const parseCookies = (cookieHeader = "") => cookieHeader.split(";").reduce((cookies, pair) => {
  const [name, ...rest] = pair.split("=");
  const value = rest.join("=");
  if (!name || !value) return cookies;
  cookies[name.trim()] = decodeURIComponent(value.trim());
  return cookies;
}, {});

const validateSocketPayload = (schema, payload) => {
  const { error, value } = schema.validate(payload, {
    abortEarly: false,
    convert: true,
    allowUnknown: false,
  });
  return {
    value,
    error: error?.details.map((detail) => detail.message).join(", "),
  };
};

const sendError = (socket, acknowledge, event, code, message, retryAfter) => {
  const payload = { event, code, message };
  if (retryAfter !== undefined) payload.retryAfter = retryAfter;
  if (typeof acknowledge === "function") acknowledge({ error: payload });
  else socket.emit("chatError", payload);
};

const allowMessage = async (userId) => {
  const [allowed, retryAfter] = await redisClient.eval(rateLimiterScript, {
    keys: [`rate_limit:chat:messages:user:${userId}`],
    arguments: [String(messageLimit.capacity), String(messageLimit.refillRate)],
  });
  return { allowed: Number(allowed) === 1, retryAfter: Number(retryAfter) };
};

const verifyMembership = async (tripId, userId, transaction) => TripMembers.findOne({
  where: { tripId, userId },
  transaction,
  lock: transaction.LOCK.UPDATE,
});

let ioInstance = null;
const userSockets = new Map();
const lastSeenMap = new Map();

export const getPresenceSnapshot = () => ({
  onlineUserIds: Array.from(userSockets.keys()),
  lastSeenByUser: Object.fromEntries(lastSeenMap),
});

export const emitNotificationToUser = (userId, event, payload) => {
  if (!userSockets) return;
  const sockets = userSockets.get(Number(userId)) || [];
  for (const s of sockets) {
    try {
      s.emit(event, payload);
    } catch {}
  }
};

export const broadcastNotification = (event, payload) => {
  if (ioInstance) {
    try {
      ioInstance.emit(event, payload);
    } catch {}
  }
};

export const emitTripUpdate = (tripId, payload) => {
  if (ioInstance) {
    try {
      const normalizedTripId = String(tripId);
      ioInstance.to(`trip:${normalizedTripId}`).emit("tripExpenseUpdated", {
        tripId: normalizedTripId,
        ...payload,
      });
      ioInstance.emit("tripExpenseUpdated", {
        tripId: normalizedTripId,
        ...payload,
      });
    } catch {}
  }
};

export const emitTripChatMessage = (payload) => {
  if (!ioInstance || !payload) return;
  try {
    if (payload.type === "private" && payload.recipientId) {
      for (const s of userSockets.get(Number(payload.recipientId)) || []) {
        s.emit("privateMessage", payload);
      }
      for (const s of userSockets.get(Number(payload.senderId)) || []) {
        s.emit("privateMessage", payload);
      }
    } else if (payload.tripId) {
      ioInstance.to(`trip:${String(payload.tripId)}`).emit("groupMessage", payload);
    }
  } catch {}
};

const initializeSocketServer = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: frontendUrl,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });
  ioInstance = io;

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie || "");
      const headerAuth = socket.handshake.headers.authorization;
      const bearerToken = headerAuth && headerAuth.startsWith("Bearer ") ? headerAuth.slice(7) : null;
      const handshakeToken = socket.handshake.auth?.token;
      const token = cookies.accessToken || cookies.token || bearerToken || handshakeToken;
      if (!token || !accessSecret) return next(new Error("Unauthorized"));

      const decoded = jwt.verify(token, accessSecret, { algorithms: ["HS256"] });
      if (!decoded || typeof decoded !== "object" || !decoded.userId || !decoded.sessionId) {
        return next(new Error("Unauthorized"));
      }

      const [user, session] = await Promise.all([
        userAuth.findByPk(decoded.userId),
        authSession.findOne({
          where: {
            id: decoded.sessionId,
            userId: decoded.userId,
            expires_at: { [Op.gt]: new Date() },
          },
        }),
      ]);
      if (!user || !session) return next(new Error("Unauthorized"));

      socket.user = user;
      return next();
    } catch (error) {
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    const sockets = userSockets.get(userId) || [];
    userSockets.set(userId, [...sockets, socket]);
    lastSeenMap.set(userId, new Date().toISOString());

    // Send full live presence snapshot to the connecting client & broadcast online status
    socket.emit("presenceSync", getPresenceSnapshot());
    io.emit("userOnline", { userId, ...getPresenceSnapshot() });

    socket.on("getPresence", (acknowledge) => {
      if (typeof acknowledge === "function") {
        acknowledge(getPresenceSnapshot());
      }
    });

    socket.on("joinTrip", async (payload = {}, acknowledge) => {
      const { value, error } = validateSocketPayload(tripSocketPayloadSchema, payload);
      if (error) {
        return sendError(socket, acknowledge, "joinTrip", "INVALID_TRIP", error);
      }
      const normalizedTripId = value.tripId;
      try {
        const membership = await TripMembers.findOne({ where: { tripId: normalizedTripId, userId } });
        if (!membership) {
          return sendError(socket, acknowledge, "joinTrip", "FORBIDDEN", "You are not a member of this trip");
        }
        await socket.join(`trip:${normalizedTripId}`);
        if (typeof acknowledge === "function") acknowledge({ success: true });
      } catch (error) {
        console.error("Socket trip join failed:", error);
        sendError(socket, acknowledge, "joinTrip", "INTERNAL_ERROR", "Unable to join trip");
      }
    });

    socket.on("leaveTrip", (payload = {}) => {
      const { value, error } = validateSocketPayload(tripSocketPayloadSchema, payload);
      if (!error) socket.leave(`trip:${value.tripId}`);
    });

    socket.on("groupMessage", async (payload = {}, acknowledge) => {
      try {
        const { value, error } = validateSocketPayload(groupMessageSchema, payload);
        if (error) return sendError(socket, acknowledge, "groupMessage", "INVALID_MESSAGE", error);
        const { tripId: normalizedTripId, message: trimmedMessage } = value;
        const limit = await allowMessage(userId);
        if (!limit.allowed) {
          return sendError(socket, acknowledge, "groupMessage", "RATE_LIMITED", "Too many messages. Please try again later.", limit.retryAfter);
        }
        const chat = await sequelize.transaction(async (transaction) => {
          const membership = await verifyMembership(normalizedTripId, userId, transaction);
          if (!membership) throw Object.assign(new Error("You are not a member of this trip"), { code: "FORBIDDEN" });
          return chatMessages.create({
            tripId: normalizedTripId,
            senderId: userId,
            message: trimmedMessage,
            type: "group",
          }, { transaction });
        });

        const payload = {
          id: chat.id,
          tripId: normalizedTripId,
          senderId: userId,
          senderName: socket.user.name,
          message: chat.message,
          type: "group",
          createdAt: chat.createdAt,
        };
        io.to(`trip:${normalizedTripId}`).emit("groupMessage", payload);
        if (typeof acknowledge === "function") acknowledge({ success: true, message: payload });
      } catch (error) {
        console.error("Group chat message failed:", error);
        sendError(socket, acknowledge, "groupMessage", error.code || "INTERNAL_ERROR", error.code === "FORBIDDEN" ? error.message : "Unable to send message");
      }
    });

    socket.on("privateMessage", async (payload = {}, acknowledge) => {
      try {
        const { value, error } = validateSocketPayload(privateMessageSchema, payload);
        if (error) return sendError(socket, acknowledge, "privateMessage", "INVALID_MESSAGE", error);
        const { tripId: normalizedTripId, recipientId: normalizedRecipientId, message: trimmedMessage } = value;
        const limit = await allowMessage(userId);
        if (!limit.allowed) {
          return sendError(socket, acknowledge, "privateMessage", "RATE_LIMITED", "Too many messages. Please try again later.", limit.retryAfter);
        }
        if (normalizedRecipientId === userId) {
          return sendError(socket, acknowledge, "privateMessage", "INVALID_MESSAGE", "You cannot send a private message to yourself");
        }

        const chat = await sequelize.transaction(async (transaction) => {
          const memberships = await TripMembers.findAll({
            where: { tripId: normalizedTripId, userId: { [Op.in]: [userId, normalizedRecipientId] } },
            transaction,
            lock: transaction.LOCK.UPDATE,
            order: [["userId", "ASC"]],
          });
          const memberIds = new Set(memberships.map((membership) => Number(membership.userId)));
          if (!memberIds.has(userId) || !memberIds.has(normalizedRecipientId)) {
            throw Object.assign(new Error("Both users must be members of this trip"), { code: "FORBIDDEN" });
          }
          return chatMessages.create({
            tripId: normalizedTripId,
            senderId: userId,
            recipientId: normalizedRecipientId,
            message: trimmedMessage,
            type: "private",
          }, { transaction });
        });

        const payload = {
          id: chat.id,
          tripId: normalizedTripId,
          senderId: userId,
          senderName: socket.user.name,
          recipientId: normalizedRecipientId,
          message: chat.message,
          type: "private",
          createdAt: chat.createdAt,
        };
        for (const recipientSocket of userSockets.get(normalizedRecipientId) || []) {
          recipientSocket.emit("privateMessage", payload);
        }
        socket.emit("privateMessage", payload);
        if (typeof acknowledge === "function") acknowledge({ success: true, message: payload });
      } catch (error) {
        console.error("Private chat message failed:", error);
        sendError(socket, acknowledge, "privateMessage", error.code || "INTERNAL_ERROR", error.code === "FORBIDDEN" ? error.message : "Unable to send message");
      }
    });

    socket.on("publicTripInquiryMessage", async (payload = {}, acknowledge) => {
      try {
        const { value, error } = validateSocketPayload(publicInquiryMessageSchema, payload);
        if (error) return sendError(socket, acknowledge, "publicTripInquiryMessage", "INVALID_MESSAGE", error);
        const { tripId: normalizedTripId, visitorId: normalizedVisitorId, message } = value;
        const limit = await allowMessage(userId);
        if (!limit.allowed) {
          return sendError(socket, acknowledge, "publicTripInquiryMessage", "RATE_LIMITED", "Too many messages. Please try again later.", limit.retryAfter);
        }
        const result = await sendPublicTripInquiry({
          tripId: normalizedTripId,
          userId,
          visitorId: normalizedVisitorId,
          message,
        });
        const messagePayload = {
          id: result.message.id,
          conversationId: result.conversation.id,
          tripId: normalizedTripId,
          visitorId: result.conversation.visitorId,
          adminId: result.conversation.adminId,
          senderId: userId,
          senderName: result.senderName,
          message: result.message.message,
          createdAt: result.message.createdAt,
        };

        for (const recipientSocket of userSockets.get(Number(result.recipientId)) || []) {
          recipientSocket.emit("publicTripInquiryMessage", messagePayload);
        }
        socket.emit("publicTripInquiryMessage", messagePayload);
        if (typeof acknowledge === "function") acknowledge({ success: true, message: messagePayload });
      } catch (error) {
        console.error("Public trip inquiry message failed:", error);
        sendError(
          socket,
          acknowledge,
          "publicTripInquiryMessage",
          error.code || "INTERNAL_ERROR",
          error.statusCode ? error.message : "Unable to send inquiry message"
        );
      }
    });

    socket.on("disconnect", () => {
      const remainingSockets = (userSockets.get(userId) || []).filter((connectedSocket) => connectedSocket.id !== socket.id);
      if (remainingSockets.length) {
        userSockets.set(userId, remainingSockets);
      } else {
        userSockets.delete(userId);
        const nowIso = new Date().toISOString();
        lastSeenMap.set(userId, nowIso);
        io.emit("userOffline", { userId, lastSeenAt: nowIso, ...getPresenceSnapshot() });
      }
    });
  });

  return io;
};

export default initializeSocketServer;