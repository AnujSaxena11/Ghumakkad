import { Trips, TripMembers } from "../config/db.js";
import asyncHandler from "../utils/asyncHandler.js";

export const getAllPublicTrips = asyncHandler(async (req, res) => {
    const { page, limit } = req.query;
    const boundedLimit = Math.min(50, limit);
    const offset = (page - 1) * boundedLimit;

    const {count, rows} = await Trips.findAndCountAll({
        where: {isPublic: true},
        attributes: ["id", "name", "desc", "startDate", "endDate", "totalDays", "maxPeople"],
        limit: boundedLimit,
        offset,
        order: [["createdAt", "DESC"]]
    })
    
    const trips = await Promise.all(rows.map(async (trip) => {
        const memberCount = await TripMembers.count({ where: { tripId: trip.id } });
        return {
            ...trip.toJSON(),
            memberCount,
            spotsRemaining: Math.max(0, trip.maxPeople - memberCount),
        };
    }));

    res.status(200).json({
        message: "Fetched all public trips successfully", 
        trips,
        pagination: {
            totalTrips: count,
            currentPage: page,
            totalPages: Math.ceil(count/boundedLimit),
            limit: boundedLimit
        }
    });
});


export const getPublicTripById = asyncHandler(async (req, res) => {
    const { tripId } = req.params;

    const trip = await Trips.findOne({
        where: {
            id: tripId,
            isPublic: true,
        },
        attributes: [
            "id",
            "name",
            "desc",
            "startDate",
            "endDate",
            "totalDays",
            "maxPeople",
            "createdAt",
        ],
    });

    if (!trip) {
        const error = new Error("Public trip does not exist");
        error.statusCode = 404;
        throw error;
    }

    const memberCount = await TripMembers.count({ where: { tripId: trip.id } });

    return res.status(200).json({
        message: "Fetched public trip successfully",
        trip: {
            ...trip.toJSON(),
            memberCount,
            spotsRemaining: Math.max(0, trip.maxPeople - memberCount),
        },
    });
});