import {
    Trips,
    TripJoinRequests,
    TripMembers,
    PublicTripInquiryConversations,
    PublicTripInquiryMessages,
    userAuth,
    sequelize,
} from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";

function hasTripStarted(trip) {
    if (!trip?.startDate) return false;
    const now = new Date();
    const todayYMD = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return String(trip.startDate).slice(0, 10) <= todayYMD;
}

// helper function for join requests
async function reqJoinValidate(userId, tripId, transaction) {
    const trip = await Trips.findByPk(tripId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
    });
    if (!trip) {
        const error = new Error("Trip does not exists");
        error.statusCode = 404;
        throw error;
    }

    if (hasTripStarted(trip)) {
        const error = new Error("This trip has already started. Crew is final and no new members can join.");
        error.statusCode = 400;
        throw error;
    }

    const existingReq = await TripJoinRequests.findOne({ where: { userId, tripId, status: "pending" }, transaction });
    if (existingReq) {
        const error = new Error("Already requested to join the trip");
        error.statusCode = 400;
        throw error;
    }

    const existingMember = await TripMembers.findOne({ where: { userId, tripId }, transaction });
    if (existingMember) {
        const error = new Error("Already member of the trip");
        error.statusCode = 400;
        throw error;
    }
    return trip;
};

// helper funtion for accept/reject requests
async function requestAction(userId, tripId, transaction) {
    const trip = await Trips.findByPk(tripId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
    });
    if (!trip) {
        const error = new Error("Trip does not exists");
        error.statusCode = 404;
        throw error;
    }

    const acceptedMember = await TripMembers.findOne({ where: { userId, tripId }, transaction });
    if (acceptedMember) {
        const error = new Error("Member already accepted");
        error.statusCode = 400;
        throw error;
    }

    const requestedMember = await TripJoinRequests.findOne({ where: { userId, tripId, status: "pending" }, transaction });
    if (!requestedMember) {
        const error = new Error("Request does not exists");
        error.statusCode = 404;
        throw error;
    }
    if (requestedMember.status !== "pending") {
        const error = new Error("Request is no longer pending");
        error.statusCode = 400;
        throw error;
    }
    return { trip, request: requestedMember };
}

export const requestTripByCode = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
    const { joinCode } = req.body;
    const userId = req.user.id;

    const result = await sequelize.transaction(async (transaction) => {
        const trip = await Trips.findByPk(tripId, {
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        if (!trip) {
            const error = new Error("Trip does not exists");
            error.statusCode = 404;
            throw error;
        }
        if (joinCode !== trip.joinCode) {
            const error = new Error("Incorrect code");
            error.statusCode = 400;
            throw error;
        }

        const member = await TripMembers.findOne({ where: { userId, tripId }, transaction });
        if (member) return { status: "joined", trip, request: null, created: false };

        const pendingRequest = await TripJoinRequests.findOne({
            where: { userId, tripId, status: "pending" },
            transaction,
        });
        if (pendingRequest) return { status: "pending", trip, request: pendingRequest, created: false };

        await reqJoinValidate(userId, tripId, transaction);
        const request = await TripJoinRequests.create({ userId, tripId, type: "code" }, { transaction });
        return { status: "pending", trip, request, created: true };
    });
    return res.status(result.created ? 201 : 200).json({
        message: result.status === "joined"
            ? "You are already a member of this trip"
            : !result.created
                ? "Your join request is already pending"
                : "Request sent successfully",
        status: result.status,
        request: result.request,
        trip: {
            id: result.trip.id,
            joinCode: result.trip.joinCode,
            name: result.trip.name,
        },
    });
});

export const requestPublicTrip = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
    const userId = req.user.id;

    const newReq = await sequelize.transaction(async (transaction) => {
        const trip = await reqJoinValidate(userId, tripId, transaction);
        if (!trip.isPublic) {
            const error = new Error("Cannot request private trips");
            error.statusCode = 403;
            throw error;
        }
        return TripJoinRequests.create({ userId, tripId, type: "public" }, { transaction });
    });
    res.status(201).json({ message: "Request sent successfully", newReq });
});

export const getMyTripRequests = asyncHandler(async (req, res) => {
    const allRequests = await TripJoinRequests.findAll({
        where: { userId: req.user.id },
        include: [{
            model: Trips,
            attributes: ["id", "joinCode", "name", "startDate", "endDate", "isPublic", "maxPeople"],
        }],
        order: [["createdAt", "DESC"]],
    });
    res.status(200).json({ message: "Your pending trip requests retrieved successfully", allRequests });
});


export const getTripRequests = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
    const trip = await Trips.findByPk(tripId);
    if (!trip) {
        const error = new Error("Trip does not exists");
        error.statusCode = 404;
        throw error;
    }
    const allRequests = await TripJoinRequests.findAll({
        where: { tripId },
        include: [
            {
                model: userAuth,
                attributes: ["id", "name", "email"]
            },
        ],
        order: [["createdAt", "DESC"]],
    });
    res.status(200).json({ message: "Successfully fetched all requests", allRequests });
});


export const cancelRequest = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
    const userId = req.user.id;

    await sequelize.transaction(async (transaction) => {
        const trip = await Trips.findByPk(tripId, {
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        if (!trip) {
            const error = new Error("Trip does not exists");
            error.statusCode = 404;
            throw error;
        }
        const request = await TripJoinRequests.findOne({ where: { userId, tripId, status: "pending" }, transaction });
        if (!request) {
            const error = new Error("No request exists");
            error.statusCode = 404;
            throw error;
        }
        await request.destroy({ transaction });
    });
    res.status(200).json({ message: "Cancelled request successfully" });
});

export const acceptRequest = asyncHandler(async (req, res) => {
    const {tripId} = req.params;
    const userId = req.body.userId;

    await sequelize.transaction(async (transaction) => {
        const { trip, request } = await requestAction(userId, tripId, transaction);

        if (hasTripStarted(trip)) {
            const error = new Error("This trip has already started. Crew is final and no new members can be added.");
            error.statusCode = 400;
            throw error;
        }

        const maxPeople = Number(trip.maxPeople);
        const currCount = await TripMembers.count({where: {tripId}, transaction});
        
        if(currCount + 1 > maxPeople){
            const error = new Error("Max limit exceeded");
            error.statusCode = 400;
            throw error;
        }
        await request.update({ status: "accepted" }, { transaction });
        await TripMembers.create({ userId, tripId: trip.id, role: "member" }, { transaction });
    });
    res.status(200).json({ message: "Request accepted successfully" });
});

export const rejectRequest = asyncHandler(async (req, res) => {
    const {tripId} = req.params;
    const userId = req.body.userId;

    await sequelize.transaction(async (transaction) => {
        const { request } = await requestAction(userId, tripId, transaction);
        await request.update({ status: "declined" }, { transaction });
        const conversation = await PublicTripInquiryConversations.findOne({
            where: { tripId, visitorId: userId },
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        if (conversation) {
            await PublicTripInquiryMessages.destroy({
                where: { conversationId: conversation.id },
                transaction,
            });
            await conversation.destroy({ transaction });
        }
    });
    res.status(200).json({ message: "Request rejected successfully" });
});