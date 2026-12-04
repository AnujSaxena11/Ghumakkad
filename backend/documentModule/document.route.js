import express from "express";
import rateLimiter from "../middlewares/rateLimiter.js";
import { ipKey, userKey } from "../utils/rateLimiterKeys.js";
import upload from "../config/multer.js";
import csrfProtection from "../middlewares/csrfProtection.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import validate from "../middlewares/validate.js";
import isTripMember from "../middlewares/isTripMember.js";
import asyncHandler from "../utils/asyncHandler.js";
import { TripMembers } from "../config/db.js";
import { createDoc, deleteDoc, getAllDocs, getDocById, streamDocFile, proxyCloudFile, updateDoc, uploadCloudOnly } from "./document.controller.js";
import DocumentValidator from "../validations/DocumentValidator.js";
const { docIdParamsSchema, tripIdParamsSchema, updateDocSchema } = DocumentValidator;
const router = express.Router();

const ipLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: ipKey, capacity, refillRate }]
});

const userLimit = (capacity, refillRate) => rateLimiter({
    limits: [{ keyGenerator: userKey, capacity, refillRate }]
});

router.post(
    "/upload-cloud",
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(60, 2),
    upload.single('file'),
    uploadCloudOnly
);

router.post(
    "/trips/upload-doc/:tripId",
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(60, 2),
    validate(tripIdParamsSchema, "params"),
    isTripMember,
    upload.single('file'), 
    createDoc
);

router.get(
    "/trips/:tripId/docs",
    ipLimit(60, 2),
    csrfProtection,
    authMiddleware,
    userLimit(60, 2),
    validate(tripIdParamsSchema, "params"),
    getAllDocs
);

router.get(
    "/proxy",
    ipLimit(60, 2),
    authMiddleware,
    userLimit(60, 2),
    proxyCloudFile
);

router.get(
    "/docs/:docId/file",
    ipLimit(60, 2),
    authMiddleware,
    userLimit(60, 2),
    validate(docIdParamsSchema, "params"),
    streamDocFile
);

router.route("/docs/:docId")
    .get(
        ipLimit(60, 2),
        csrfProtection,
        authMiddleware,
        userLimit(60, 2),
        validate(docIdParamsSchema, "params"),
        getDocById
    )
    .patch(
        ipLimit(10, 0.2),
        csrfProtection,
        authMiddleware,
        userLimit(10, 0.2),
        validate(docIdParamsSchema, "params"),
        validate(updateDocSchema),
        updateDoc
    )
    .delete(
        ipLimit(10, 0.2),
        csrfProtection,
        authMiddleware,
        userLimit(10, 0.2),
        validate(docIdParamsSchema, "params"),
        deleteDoc
    )

export default router;