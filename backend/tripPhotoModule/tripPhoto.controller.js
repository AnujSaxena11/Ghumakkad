import { Op } from "sequelize";
import { TripMembers, TripPhotos, Trips, sequelize, userAuth } from "../config/db.js";
import cloudinary from "../config/cloudinary.js";
import asyncHandler from "../utils/asyncHandler.js";
import TripPhotoValidator from "../validations/TripPhotoValidator.js";
const { photoCaptionSchema } = TripPhotoValidator;

const httpError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const getTripMember = (userId, tripId, transaction) => TripMembers.findOne({
    where: { userId, tripId },
    transaction,
});

const removeCloudinaryImage = async (publicId) => {
    if (publicId) await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
};

export const uploadTripPhoto = asyncHandler(async (req, res) => {
    if (!req.file) throw httpError("A trip image is required", 400);

    const { error: validationError, value } = photoCaptionSchema.validate(req.body, {
        abortEarly: false,
        convert: true,
        allowUnknown: false,
    });
    if (validationError) {
        try {
            await removeCloudinaryImage(req.file.public_id || req.file.filename);
        } catch (cleanupError) {
            console.error("Unable to remove invalid trip photo from Cloudinary:", cleanupError);
        }
        throw httpError(validationError.details.map((detail) => detail.message).join(", "), 400);
    }
    req.body = value;
    const caption = value.caption || null;

    try {
        const photo = await sequelize.transaction(async (transaction) => {
            const member = await getTripMember(req.user.id, req.params.tripId, transaction);
            if (!member) throw httpError("You are not a member of this trip", 403);

            const imageUrl = req.file.secure_url || req.file.url || req.file.path;
            const publicId = req.file.public_id || req.file.filename || req.file.originalname || `photo_${Date.now()}`;
            if (!imageUrl) throw httpError("Cloud storage did not return an image URL", 502);

            return TripPhotos.create({
                tripId: req.params.tripId,
                userId: req.user.id,
                imageUrl,
                publicId,
                caption,
            }, { transaction });
        });

        res.status(201).json({
            message: "Trip photo uploaded successfully",
            photo: {
                id: photo.id,
                tripId: photo.tripId,
                userId: photo.userId,
                imageUrl: photo.imageUrl,
                caption: photo.caption,
                createdAt: photo.createdAt,
            },
        });
    } catch (error) {
        try {
            await removeCloudinaryImage(req.file.public_id || req.file.filename);
        } catch (cleanupError) {
            console.error("Unable to remove unlinked trip photo from Cloudinary:", cleanupError);
        }
        throw error;
    }
});

export const getTripPhotos = asyncHandler(async (req, res) => {
    const member = await getTripMember(req.user.id, req.params.tripId);
    if (!member) throw httpError("You are not a member of this trip", 403);

    const photos = await TripPhotos.findAll({
        where: { tripId: req.params.tripId },
        attributes: ["id", "tripId", "userId", "imageUrl", "caption", "createdAt"],
        include: [{
            model: userAuth,
            as: "uploader",
            attributes: ["id", "name"],
        }],
        order: [["createdAt", "DESC"]],
    });
    res.status(200).json({ photos });
});

export const getMyMemories = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const memberships = await TripMembers.findAll({
        where: { userId },
        attributes: ["tripId"],
    });
    const tripIds = memberships.map((m) => m.tripId);
    if (tripIds.length === 0) {
        return res.status(200).json({ photos: [] });
    }

    const photos = await TripPhotos.findAll({
        where: { tripId: { [Op.in]: tripIds } },
        attributes: ["id", "tripId", "userId", "imageUrl", "caption", "createdAt"],
        include: [
            {
                model: Trips,
                attributes: ["id", "name", "joinCode", "startDate", "endDate"],
            },
            {
                model: userAuth,
                as: "uploader",
                attributes: ["id", "name"],
            },
        ],
        order: [["createdAt", "DESC"]],
    });

    res.status(200).json({ photos });
});

export const deleteTripPhoto = asyncHandler(async (req, res) => {
    const photo = await sequelize.transaction(async (transaction) => {
        const currentPhoto = await TripPhotos.findByPk(req.params.photoId, {
            transaction,
            lock: transaction.LOCK.UPDATE,
        });
        if (!currentPhoto) throw httpError("Trip photo not found", 404);

        const member = await getTripMember(req.user.id, currentPhoto.tripId, transaction);
        if (!member) throw httpError("You are not a member of this trip", 403);
        if (Number(currentPhoto.userId) !== Number(req.user.id)) {
            throw httpError("Only the user who posted this photo can delete it", 403);
        }

        await currentPhoto.destroy({ transaction });
        return currentPhoto;
    });

    await removeCloudinaryImage(photo.publicId);
    res.status(200).json({ message: "Trip photo deleted successfully" });
});