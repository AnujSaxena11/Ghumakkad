import {
  PublicTripInquiryConversations,
  PublicTripInquiryMessages,
  Trips,
  TripMembers,
  userAuth,
  sequelize,
} from "../config/db.js";


const invalidRequest = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const getTripAndAdmin = async (tripId, transaction, lock) => {
  const trip = await Trips.findByPk(tripId, { transaction, lock });
  if (!trip) throw invalidRequest("Trip does not exist", 404);

  const admin = await TripMembers.findOne({
    where: { tripId, role: "admin" },
    order: [["createdAt", "ASC"]],
    transaction,
    lock,
  });
  if (!admin) throw invalidRequest("Trip admin was not found", 409);
  return { trip, adminId: admin.userId };
};

export const sendPublicTripInquiry = async ({ tripId, userId, visitorId, message }) => {
  const trimmedMessage = typeof message === "string" ? message.trim() : "";
  if (!trimmedMessage || trimmedMessage.length > 4000) {
    throw invalidRequest("Message must contain between 1 and 4000 characters");
  }

  return sequelize.transaction(async (transaction) => {
    const { trip, adminId } = await getTripAndAdmin(tripId, transaction, transaction.LOCK.UPDATE);
    let conversation;

    if (Number(userId) === Number(adminId)) {
      if (!visitorId || Number(visitorId) === Number(adminId)) {
        throw invalidRequest("A valid visitor ID is required", 400);
      }
      conversation = await PublicTripInquiryConversations.findOne({
        where: { tripId, visitorId, adminId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!conversation) throw invalidRequest("Inquiry conversation does not exist", 404);
    } else {
      if (visitorId && Number(visitorId) !== Number(userId)) {
        throw invalidRequest("You can only message as yourself", 403);
      }
      if (!trip.isPublic) throw invalidRequest("Only public trips accept inquiries", 403);

      const membership = await TripMembers.findOne({ where: { tripId, userId }, transaction });
      if (membership) throw invalidRequest("Trip members should use the trip chat", 403);

      [conversation] = await PublicTripInquiryConversations.findOrCreate({
        where: { tripId, visitorId: userId },
        defaults: { tripId, visitorId: userId, adminId },
        transaction,
      });
      if (Number(conversation.adminId) !== Number(adminId)) {
        throw invalidRequest("Trip admin changed; start a new inquiry", 409);
      }
    }

    const inquiryMessage = await PublicTripInquiryMessages.create({
      conversationId: conversation.id,
      senderId: userId,
      message: trimmedMessage,
    }, { transaction });
    conversation.changed("updatedAt", true);
    await conversation.save({ transaction });

    const sender = await userAuth.findByPk(userId, {
      attributes: ["id", "name"],
      transaction,
    });
    return {
      conversation,
      message: inquiryMessage,
      senderName: sender?.name || "Unknown",
      recipientId: Number(userId) === Number(adminId) ? conversation.visitorId : adminId,
    };
  });
};

export const getPublicTripInquiryHistory = async ({ tripId, userId, visitorId }) => {
  const { trip, adminId } = await getTripAndAdmin(tripId);
  const isAdmin = Number(userId) === Number(adminId);
  const conversationVisitorId = isAdmin ? Number(visitorId) : Number(userId);
  if (!Number.isSafeInteger(conversationVisitorId) || conversationVisitorId < 1) {
    throw invalidRequest("A valid visitor ID is required");
  }
  if (!isAdmin && visitorId && Number(visitorId) !== Number(userId)) {
    throw invalidRequest("You can only view your own inquiry", 403);
  }
  if (!isAdmin) {
    if (!trip.isPublic) throw invalidRequest("Only public trips accept inquiries", 403);
    const membership = await TripMembers.findOne({ where: { tripId, userId } });
    if (membership) throw invalidRequest("Trip members should use the trip chat", 403);
  }

  const conversation = await PublicTripInquiryConversations.findOne({
    where: { tripId, visitorId: conversationVisitorId, adminId },
  });
  if (!conversation) throw invalidRequest("Inquiry conversation does not exist", 404);

  const messages = await PublicTripInquiryMessages.findAll({
    where: { conversationId: conversation.id },
    include: [{ model: userAuth, as: "sender", attributes: ["id", "name"] }],
    order: [["createdAt", "DESC"]],
    limit: 100,
  });
  return {
    conversation: {
      id: conversation.id,
      tripId: conversation.tripId,
      visitorId: conversation.visitorId,
      adminId: conversation.adminId,
    },
    messages: messages.reverse().map((item) => ({
      id: item.id,
      senderId: item.senderId,
      senderName: item.sender?.name || "Unknown",
      message: item.message,
      createdAt: item.createdAt,
    })),
  };
};

export const listPublicTripInquiries = async ({ tripId, userId }) => {
  const { adminId } = await getTripAndAdmin(tripId);
  if (Number(userId) !== Number(adminId)) {
    throw invalidRequest("Only the trip admin can view inquiries", 403);
  }

  const conversations = await PublicTripInquiryConversations.findAll({
    where: { tripId, adminId },
    attributes: ["id", "tripId", "visitorId", "adminId", "createdAt", "updatedAt"],
    include: [
      { model: userAuth, as: "visitor", attributes: ["id", "name", "email"] },
      {
        model: PublicTripInquiryMessages,
        as: "messages",
        attributes: ["id", "senderId", "message", "createdAt"],
        separate: true,
        limit: 1,
        order: [["createdAt", "DESC"]],
      },
    ],
    order: [["updatedAt", "DESC"]],
    limit: 100,
  });
  return conversations;
};

