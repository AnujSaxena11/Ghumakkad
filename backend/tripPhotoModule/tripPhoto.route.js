import { Router } from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import validate from "../middlewares/validate.js";
import csrfProtection from "../middlewares/csrfProtection.js";
import rateLimiter from "../middlewares/rateLimiter.js";
import asyncHandler from "../utils/asyncHandler.js";
import isTripMember from "../middlewares/isTripMember.js";
import uploadTripPhoto from "../config/tripPhotoMulter.js";
import { ipKey, userKey } from "../utils/rateLimiterKeys.js";
import { deleteTripPhoto, getMyMemories, getTripPhotos, uploadTripPhoto as saveTripPhoto } from "./tripPhoto.controller.js";
import TripPhotoValidator from "../validations/TripPhotoValidator.js";
const { photoIdParamsSchema, tripIdParamsSchema } = TripPhotoValidator;

const router = Router();
const ipLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: ipKey, capacity, refillRate }],
});
const userLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: userKey, capacity, refillRate }],
});

const parseImage = (req, res, next) => {
    uploadTripPhoto.fields([
        { name: "file", maxCount: 1 },
        { name: "photo", maxCount: 1 },
        { name: "image", maxCount: 1 },
    ])(req, res, (error) => {
        if (error) {
            if (error.code === "LIMIT_FILE_SIZE") error.statusCode = 413;
            else if (!error.statusCode) error.statusCode = 400;
            return next(error);
        }
        if (req.files) {
            req.file = req.files.file?.[0] || req.files.photo?.[0] || req.files.image?.[0];
        }
        return next();
    });
};

// Direct Cloudinary Upload Route (Authenticated users only)
router.post(
    "/upload",
    ipLimit(30, 1),
    authMiddleware,
    userLimit(30, 1),
    parseImage,
    asyncHandler(async (req, res) => {
        if (!req.file) {
            return res.status(400).json({ error: "An image file is required" });
        }
        const secureUrl = req.file.path || req.file.secure_url || req.file.url;
        res.status(200).json({
            success: true,
            message: "Trip photo uploaded to Cloudinary successfully",
            url: secureUrl,
            publicId: req.file.filename || req.file.public_id,
            caption: req.body?.caption || "",
        });
    })
);

router.get(
    "/my-memories",
    ipLimit(60, 2),
    authMiddleware,
    userLimit(60, 2),
    getMyMemories
);

router.get(
    "/trips/:tripId/photos",
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(60, 2),
    validate(tripIdParamsSchema, "params"),
    getTripPhotos
);

router.post(
    "/trips/:tripId/photos",
    ipLimit(10, 0.2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(tripIdParamsSchema, "params"),
    isTripMember,
    parseImage,
    saveTripPhoto
);

router.delete(
    "/:photoId",
    ipLimit(10, 0.2),
    csrfProtection,
    authMiddleware,
    userLimit(10, 0.2),
    validate(photoIdParamsSchema, "params"),
    deleteTripPhoto
);

export default router;