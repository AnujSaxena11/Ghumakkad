import { Op } from "sequelize";
import {
    Trips,
    TripMembers,
    TripJoinRequests,
    userAuth,
    ExpenseSettlements,
    Documents,
    sequelize,
    Itinerary,
    Days,
    Budgets,
    BudgetQuestions,
    DestinationQuestions,
    Destinations,
    Slots,
} from "../config/db.js";
import { randomBytes } from "node:crypto";
import asyncHandler from "../utils/asyncHandler.js";
import { getTripBalances } from "../expenseModule/expense.controller.js";

function isStartDateReachedOrPassed(startDate) {
    if (!startDate) return false;
    const now = new Date();
    const todayYMD = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return String(startDate).slice(0, 10) <= todayYMD;
}

const ALPHANUM_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

async function generateUniqueJoinCode(transaction) {
    for (let attempt = 0; attempt < 25; attempt++) {
        const bytes = randomBytes(8);
        let code = "";
        for (let i = 0; i < 8; i++) {
            code += ALPHANUM_CHARS[bytes[i] % ALPHANUM_CHARS.length];
        }
        const existing = await Trips.findOne({ where: { joinCode: code }, transaction });
        if (!existing) return code;
    }
    const error = new Error("Unable to generate a unique 8-character trip code");
    error.statusCode = 500;
    throw error;
}

export const createTrip = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const { name, desc, startingLocation, destination, startDate, endDate, isPublic, maxPeople } = req.body;

    if (isPublic === true && isStartDateReachedOrPassed(startDate)) {
        const error = new Error("A trip that has already started cannot be made public and must remain private.");
        error.statusCode = 400;
        throw error;
    }

    const totalDays = (new Date(endDate) - new Date(startDate)) / 86400000 + 1;

    const newTrip = await sequelize.transaction(async (transaction) => {
        const joinCode = await generateUniqueJoinCode(transaction);
        const existingTrip = await Trips.findOne({
            where: { name, ownerId: userId },
            transaction,
        });

        if (existingTrip) {
            const error = new Error("Trip already exist with this name");
            error.statusCode = 400;
            throw error;
        }

        const overlaps = await Trips.findOne({
            where: {
                ownerId: userId,
                startDate: { [Op.lte]: endDate },
                endDate: { [Op.gte]: startDate },
            },
            transaction,
        });
        if (overlaps) {
            const error = new Error("Trip dates overlap with an existing trip");
            error.statusCode = 400;
            throw error;
        }
        const trip = await Trips.create(
            {
                name,
                desc,
                startingLocation,
                destination,
                joinCode,
                startDate,
                endDate,
                totalDays,
                ownerId: userId,
                isPublic,
                maxPeople,
            },
            { transaction },
        );
        await TripMembers.create(
            { userId, tripId: trip.id, role: "admin" },
            { transaction },
        );
        return trip;
    });
    return res
        .status(201)
        .json({ message: "Trip created successfully", trip: newTrip });
});

export const getTrips = asyncHandler(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    const allTrips = await TripMembers.findAll({
        where: { userId },
        attributes: ["userId", "tripId", "role", "createdAt"],
        include: [{ model: Trips }],
        order: [["createdAt", "DESC"]],
    });

    if (allTrips.length === 0) {
        return res.status(200).json({ message: "No trip exist", trips: [] });
    }

    // Attach accurate memberCount and hostName from TripMembers for every trip
    const tripIds = allTrips.map((m) => m.tripId);
    const allMembers = await TripMembers.findAll({
        where: { tripId: { [Op.in]: tripIds } },
        attributes: ["tripId", "userId", "role"],
        include: [{ model: userAuth, as: "user", attributes: ["id", "name"] }],
    });
    const countMap = new Map();
    const hostNameMap = new Map();
    for (const row of allMembers) {
        countMap.set(row.tripId, (countMap.get(row.tripId) || 0) + 1);
        if (row.role === "admin" && row.user?.name) {
            hostNameMap.set(row.tripId, row.user.name);
        }
    }

    const startedPublicIds = [];
    const enrichedTrips = allTrips.map((m) => {
        const plain = m.get({ plain: true });
        const count = countMap.get(m.tripId) || 1;
        const hostName = hostNameMap.get(m.tripId) || null;
        plain.memberCount = count;
        plain.hostName = hostName;
        if (plain.Trip) {
            plain.Trip.memberCount = count;
            plain.Trip.hostName = hostName;
            if (isStartDateReachedOrPassed(plain.Trip.startDate) && plain.Trip.isPublic) {
                plain.Trip.isPublic = false;
                startedPublicIds.push(plain.Trip.id);
            }
        }
        return plain;
    });

    // Permanently enforce private status in DB for any started trips that were previously public
    if (startedPublicIds.length > 0) {
        Trips.update({ isPublic: false }, { where: { id: { [Op.in]: startedPublicIds } } }).catch(() => {});
    }

    return res
        .status(200)
        .json({ message: "Trips fetched successfully", trips: enrichedTrips });
});

export const getPublicTrips = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    // Exclude any trip where the user is already a host (admin) or joined member
    const memberships = await TripMembers.findAll({
        where: { userId },
        attributes: ["tripId"],
    });
    const excludedTripIds = memberships.map((m) => m.tripId);

    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const whereClause = {
        isPublic: true,
        startDate: { [Op.gt]: today },
        ...(excludedTripIds.length > 0 ? { id: { [Op.notIn]: excludedTripIds } } : {}),
    };

    const publicTrips = await Trips.findAll({
        where: whereClause,
        include: [
            {
                model: TripMembers,
                attributes: ["userId", "role"],
                include: [{ model: userAuth, as: "user", attributes: ["id", "name"] }],
            },
        ],
        order: [["createdAt", "DESC"]],
    });

    const available = publicTrips
        .map((t) => {
            const members = t.TripMembers || [];
            const hostMember = members.find((m) => m.role === "admin");
            const memberCount = members.length;
            const maxPeople = Number(t.maxPeople) || 6;
            const spotsRemaining = Math.max(0, maxPeople - memberCount);
            return {
                id: String(t.id),
                title: t.name,
                startingLocation: t.startingLocation,
                destination: t.destination || t.name,
                description: t.desc,
                startDate: t.startDate,
                endDate: t.endDate,
                totalDays: Number(t.totalDays),
                durationDays: Number(t.totalDays),
                duration: `${Number(t.totalDays)} Days`,
                dates: `${t.startDate} – ${t.endDate}`,
                maxPeople,
                memberCount,
                spotsRemaining,
                spotsLeft: spotsRemaining,
                host: hostMember?.user?.name || "Expedition Host",
                hostName: hostMember?.user?.name || "Expedition Host",
                ownerId: hostMember?.userId || null,
                isPublic: t.isPublic,
            };
        })
        // Once a trip has started (startDate <= today), no new members can join
        .filter((t) => t.spotsRemaining > 0 && (!t.startDate || String(t.startDate).slice(0, 10) > today));

    return res.status(200).json({
        message: "Public available trips fetched successfully",
        trips: available,
    });
});

export const getTripById = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
    const userId = req.user.id;

    const member = await TripMembers.findOne({ where: { tripId, userId } });
    if (!member) {
        const error = new Error("Not authorized");
        error.statusCode = 403;
        throw error;
    }

    const trip = await Trips.findByPk(tripId, {
        include: [
            {
                model: TripMembers,
                attributes: ["userId", "role"],
                include: [{ model: userAuth, as: "user", attributes: ["id", "name", "email", "avatarUrl"] }],
            },
        ],
    });

    if (!trip) {
        const error = new Error("Trip does not exists");
        error.statusCode = 404;
        throw error;
    }

    const plain = trip.get({ plain: true });
    plain.members = (plain.TripMembers || []).map((m) => ({
        userId: m.userId,
        id: m.userId,
        name: m.user?.name || "Crew Member",
        email: m.user?.email || "",
        avatarUrl: m.user?.avatarUrl || null,
        avatar: (m.user?.name || "C").charAt(0).toUpperCase(),
        role: m.role === "admin" ? "Trip Creator & Lead Explorer" : "Confirmed Crew",
        isHost: m.role === "admin",
    }));

    res.status(200).json({ message: "Trip fetched successfully", trip: plain });
});

export const getTripByCode = asyncHandler(async (req, res) => {
    const raw = String(req.params.joinCode || "").trim().toUpperCase();
    const compact = raw.replace(/[^A-Z0-9]/g, "");
    const candidates = [raw, compact];
    if (compact.length === 8) {
        candidates.push(`${compact.slice(0, 4)}-${compact.slice(4)}`);
    }

    const trip = await Trips.findOne({
        where: { joinCode: { [Op.in]: candidates } },
        include: [
            {
                model: TripMembers,
                attributes: ["userId", "role"],
                include: [{ model: userAuth, as: "user", attributes: ["id", "name", "avatarUrl"] }],
            },
        ],
    });
    if (!trip) {
        const error = new Error("Trip not found for this code");
        error.statusCode = 404;
        throw error;
    }

    const rawMembers = trip.TripMembers || [];
    const memberCount = rawMembers.length;
    const maxPeople = Number(trip.maxPeople) || 6;
    const spotsRemaining = Math.max(0, maxPeople - memberCount);
    const isCurrentUserMember = rawMembers.some((m) => Number(m.userId) === Number(req.user?.id));
    const currentUserRequest = req.user?.id
        ? await TripJoinRequests.findOne({
            where: { userId: req.user.id, tripId: trip.id },
            order: [["createdAt", "DESC"]],
        })
        : null;
    const members = rawMembers.map((m) => ({
        userId: m.userId,
        id: m.userId,
        name: m.user?.name || "Crew Member",
        avatarUrl: m.user?.avatarUrl || null,
        avatar: (m.user?.name || "C").charAt(0).toUpperCase(),
        role: m.role === "admin" ? "Trip Creator & Lead Explorer" : "Confirmed Crew",
        isHost: m.role === "admin",
    }));

    res.status(200).json({
        message: "Trip resolved",
        trip: {
            id: trip.id,
            code: trip.joinCode,
            joinCode: trip.joinCode,
            title: trip.name,
            description: trip.desc,
            startingLocation: trip.startingLocation,
            destination: trip.destination,
            startDate: trip.startDate,
            endDate: trip.endDate,
            totalDays: trip.totalDays,
            maxPeople,
            memberCount,
            spotsRemaining,
            ownerId: trip.ownerId,
            isPublic: trip.isPublic,
            isCurrentUserMember,
            requestStatus: currentUserRequest?.status || null,
            members,
        },
    });
});

export const updateTrip = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
    const { name, desc, startingLocation, destination, startDate, endDate, isPublic, maxPeople } = req.body;

    const updateTrip = await sequelize.transaction(async (transaction) => {
        const trip = await Trips.findByPk(tripId, {
            transaction,
            lock: transaction.LOCK.UPDATE,
        });

        if (!trip) {
            const error = new Error("Trip does not exists");
            error.statusCode = 404;
            throw error;
        }

        if (name != undefined) trip.name = name;
        if (desc !== undefined) trip.desc = desc;
        if (startingLocation !== undefined) trip.startingLocation = startingLocation;
        if (destination !== undefined) trip.destination = destination;
        if (startDate) trip.startDate = startDate;
        if (endDate) trip.endDate = endDate;

        const newStartDate = startDate ?? trip.startDate;
        const newEndDate = endDate ?? trip.endDate;

        if (newStartDate > newEndDate) {
            const error = new Error("Start date cannot be after end date");
            error.statusCode = 400;
            throw error;
        }

        trip.startDate = newStartDate;
        trip.endDate = newEndDate;

        if (isPublic === true && (isStartDateReachedOrPassed(newStartDate) || isStartDateReachedOrPassed(trip.startDate))) {
            const error = new Error("Once a trip has started, it stays private forever and cannot be made public.");
            error.statusCode = 400;
            throw error;
        }

        if (isStartDateReachedOrPassed(newStartDate)) {
            trip.isPublic = false;
        } else if (isPublic !== undefined) {
            trip.isPublic = isPublic;
        }
        if (maxPeople !== undefined) {
            const currentMembers = await TripMembers.count({
                where: { tripId },
                transaction,
            });
            if (maxPeople < currentMembers) {
                const error = new Error(
                    "Maximum people cannot be lower than current membership",
                );
                error.statusCode = 400;
                throw error;
            }
            trip.maxPeople = maxPeople;
        }

        const totalDays =
            (new Date(trip.endDate) - new Date(trip.startDate)) / 86400000 + 1;
        trip.totalDays = totalDays;

        await trip.save({ transaction });
        return trip;
    });
    res.status(200).json({
        message: "Trip data updated successfully",
        updateTrip,
    });
});

export const deleteTrip = asyncHandler(async (req, res) => {
    const { tripId } = req.params;

    await sequelize.transaction(async (transaction) => {
        const trip = await Trips.findByPk(tripId, { transaction });
        if (!trip) {
            const error = new Error("Trip does not exists");
            error.statusCode = 404;
            throw error;
        }
        
        await TripMembers.destroy({ where: { tripId }, transaction });
        
        await TripJoinRequests.destroy({ where: { tripId }, transaction });
        
        const itinerary = await Itinerary.findOne({
            where: { tripId },
            transaction,
        });
        if (itinerary) {
            const days = await Days.findAll({
                where: { itineraryId: itinerary.id },
                transaction,
            });
            for (const day of days) {
                await Slots.destroy({ where: { dayId: day.id }, transaction });
            }
            await Days.destroy({
                where: { itineraryId: itinerary.id },
                transaction,
            });
            await Itinerary.destroy({ where: { tripId }, transaction });
        }
        // budget estimate - budget ques
        const budgetDetails = await Budgets.findOne({
            where: { tripId },
            transaction,
        });
        if (budgetDetails) {
            await BudgetQuestions.destroy({
                where: { budgetId: budgetDetails.id },
                transaction,
            });
        }
        await Budgets.destroy({ where: { tripId }, transaction });
        // destination rec - destination ques
        const DestinationDetails = await Destinations.findOne({
            where: { tripId },
            transaction,
        });
        if (DestinationDetails) {
            await DestinationQuestions.destroy({
                where: { destinationId: DestinationDetails.id },
                transaction,
            });
        }
        await Destinations.destroy({ where: { tripId }, transaction });
        await Documents.destroy({ where: { tripId }, transaction });
        // main trip
        await Trips.destroy({ where: { id: tripId }, transaction });
    });
    res.status(200).json({ message: "Trip deleted successfully" });
});

export const leaveTrip = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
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
        const member = await TripMembers.findOne({
            where: { tripId, userId: req.user.id },
            transaction,
        });
        if (!member) {
            const error = new Error("You are not a member of this trip");
            error.statusCode = 400;
            throw error;
        }
        if (member.role === "admin") {
            const error = new Error("Admin cannot leave trip");
            error.statusCode = 400;
            throw error;
        }
        const { balances } = await getTripBalances(tripId, transaction);
        const myBalance = balances.find((b) => Number(b.userId) === Number(req.user.id));
        const balance = Number((myBalance?.balance ?? 0).toFixed(2));
        const pendingSettlement = await ExpenseSettlements.findOne({
            where: {
                tripId,
                status: { [Op.or]: ["pending", "rejected"] },
                [Op.or]: [
                    { payerId: req.user.id },
                    { receiverId: req.user.id },
                ],
            },
            transaction,
        });
        if (balance !== 0 || pendingSettlement) {
            const error = new Error(
                "Settle all trip expenses and pending settlements before leaving",
            );
            error.statusCode = 400;
            throw error;
        }
        await TripMembers.destroy({
            where: { userId: req.user.id, tripId },
            transaction,
        });
    });
    res.status(200).json({ message: "Trip left successfully" });
});
