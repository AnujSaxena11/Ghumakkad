import { Documents, TripMembers, sequelize } from "../config/db.js";
import cloudinary from "../config/cloudinary.js";
import asyncHandler from "../utils/asyncHandler.js";
import DocumentValidator from "../validations/DocumentValidator.js";
const { createDocSchema } = DocumentValidator;

async function findTripMember(userId, tripId, transaction) {
    return TripMembers.findOne({
        where: {
            userId,
            tripId,
        },
        transaction,
    });
}

export const uploadCloudOnly = asyncHandler(async (req, res) => {
    if (!req.file) {
        const error = new Error("A document file is required");
        error.statusCode = 400;
        throw error;
    }
    const fileUrl = req.file.secure_url || req.file.url || req.file.path;
    const size = req.file.size || req.file.bytes || 0;
    res.status(201).json({
        message: "Document uploaded to cloud successfully",
        fileUrl,
        fileName: req.file.originalname,
        size,
    });
});

export const createDoc = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
    const userId = req.user.id;
    if (!req.file) {
        const error = new Error("A document file is required");
        error.statusCode = 400;
        throw error;
    }
    const { error: validationError, value } = createDocSchema.validate(req.body, {
        abortEarly: false,
        convert: true,
        allowUnknown: false,
    });
    if (validationError) {
        const cloudinaryAsset = getCloudinaryAsset(req.file.path);
        if (cloudinaryAsset) {
            try {
                await cloudinary.uploader.destroy(cloudinaryAsset.publicId, {
                    resource_type: cloudinaryAsset.resourceType,
                });
            } catch (cleanupError) {
                console.error("Unable to remove invalid document upload from Cloudinary:", cleanupError);
            }
        }
        const error = new Error(validationError.details.map((detail) => detail.message).join(", "));
        error.statusCode = 400;
        throw error;
    }
    req.body = value;
    const { title, description } = value;
    const fileUrl = req.file.secure_url || req.file.url || req.file.path;
    if (!fileUrl) {
        const error = new Error("Cloud storage did not return a valid file URL");
        error.statusCode = 502;
        throw error;
    }
    const newDoc = await sequelize.transaction(async (transaction) => {
        const findDoc = await Documents.findOne({ where: { fileUrl }, transaction });
        if (findDoc) {
            const error = new Error("Document already uploaded");
            error.statusCode = 400;
            throw error;
        }
        if (!(await findTripMember(userId, tripId, transaction))) {
            const error = new Error("Not authorized");
            error.statusCode = 403;
            throw error;
        }
        const doc = await Documents.create({
            title,
            description,
            fileUrl,
            userId,
            tripId,
        }, { transaction });
        return doc;
    });
    res.status(201).json({ message: "Document uploaded successfully", newDoc });
});

export const getAllDocs = asyncHandler(async (req, res) => {
    const { tripId } = req.params;
    if (!(await findTripMember(req.user.id, tripId))) {
        const error = new Error("Not authorized");
        error.statusCode = 403;
        throw error;
    }
    const allDocs = await Documents.findAll({ where: { tripId } });
    res.status(200).json(allDocs);
});

export const getDocById = asyncHandler(async (req, res) => {
    const { docId } = req.params;
    const findDoc = await Documents.findByPk(docId);
    if (!findDoc) {
        const error = new Error("Document does not exist");
        error.statusCode = 404;
        throw error;
    }
    if (!(await findTripMember(req.user.id, findDoc.tripId))) {
        const error = new Error("Not authorized");
        error.statusCode = 403;
        throw error;
    }
    res.status(200).json(findDoc);
});

async function streamCloudinaryUrl(res, rawUrl, title = "document", asDownload = false) {
    const targetUrl = String(rawUrl || "").replace(/^http:\/\/res\.cloudinary\.com\//i, "https://res.cloudinary.com/");
    let upstream = await fetch(targetUrl);

    // Fallback to signed Cloudinary URL if direct delivery returns 401/403
    if (!upstream.ok && (upstream.status === 401 || upstream.status === 403)) {
        const match = targetUrl.match(/\/(image|raw|video)\/upload\/(?:v\d+\/)?(.+)$/i);
        if (match) {
            const [, resourceType, rawPublicId] = match;
            const publicId = decodeURIComponent(rawPublicId.replace(/\.[^/.]+$/, ""));
            const signedUrl = cloudinary.url(rawPublicId, {
                resource_type: resourceType,
                type: "upload",
                sign_url: true,
                secure: true,
            });
            const signedRes = await fetch(signedUrl);
            if (signedRes.ok) upstream = signedRes;
            else {
                const dlUrl = cloudinary.utils.private_download_url(publicId, rawPublicId.split(".").pop() || "pdf", {
                    resource_type: resourceType,
                });
                const dlRes = await fetch(dlUrl);
                if (dlRes.ok) upstream = dlRes;
            }
        }
    }

    if (!upstream.ok) {
        const error = new Error(`Unable to retrieve document file from cloud storage (HTTP ${upstream.status})`);
        error.statusCode = 502;
        throw error;
    }

    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const upstreamType = upstream.headers.get("content-type") || "";
    const isPdfMagic = buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    const looksPdf =
        isPdfMagic ||
        upstreamType.includes("pdf") ||
        /\.pdf(\?|$)/i.test(targetUrl) ||
        /\/raw\/upload\//i.test(targetUrl);
    const contentType = looksPdf ? "application/pdf" : upstreamType || "application/octet-stream";
    const safeBase = String(title || "document").trim().replace(/[^a-zA-Z0-9._-]+/g, "_");
    const ext = looksPdf && !safeBase.toLowerCase().endsWith(".pdf") ? ".pdf" : "";
    const fileName = `${safeBase}${ext}`;

    res.setHeader("Content-Type", contentType);
    res.setHeader(
        "Content-Disposition",
        `${asDownload ? "attachment" : "inline"}; filename="${fileName}"`
    );
    return res.status(200).send(buffer);
}

export const streamDocFile = asyncHandler(async (req, res) => {
    const { docId } = req.params;
    const findDoc = await Documents.findByPk(docId);
    if (!findDoc) {
        const error = new Error("Document does not exist");
        error.statusCode = 404;
        throw error;
    }
    if (!(await findTripMember(req.user.id, findDoc.tripId))) {
        const error = new Error("Not authorized");
        error.statusCode = 403;
        throw error;
    }
    return streamCloudinaryUrl(res, findDoc.fileUrl, findDoc.title, req.query.download === "1");
});

export const proxyCloudFile = asyncHandler(async (req, res) => {
    const targetUrl = String(req.query.url || "").trim();
    const title = String(req.query.title || "document").trim();
    if (!/^https?:\/\/res\.cloudinary\.com\//i.test(targetUrl)) {
        const error = new Error("Invalid cloud document URL");
        error.statusCode = 400;
        throw error;
    }
    return streamCloudinaryUrl(res, targetUrl, title, req.query.download === "1");
});

export const updateDoc = asyncHandler(async (req, res) => {
    const { docId } = req.params;
    const updateDoc = await sequelize.transaction(async (transaction) => {
        const doc = await Documents.findByPk(docId, { transaction });
        if (!doc) {
            const error = new Error("Document does not exist");
            error.statusCode = 404;
            throw error;
        }
        if (!(await findTripMember(req.user.id, doc.tripId, transaction))) {
            const error = new Error("Not authorized");
            error.statusCode = 403;
            throw error;
        }

        const tripMember = await TripMembers.findOne({
            where: {
                userId: req.user.id,
                tripId: doc.tripId,
            },
            transaction,
        });
        if (doc.userId !== req.user.id && tripMember.role !== "admin") {
            const error = new Error(
                "Forbidden: Only uploader or trip admin can update",
            );
            error.statusCode = 403;
            throw error;
        }
        const { title, description } = req.body;
        if (title !== undefined) {
            doc.title = title;
        }
        if (description !== undefined) {
            doc.description = description;
        }
        await doc.save({ transaction });
        return doc;
    });
    res.status(200).json({ message: "Details updated successfully", updateDoc });
});

export const deleteDoc = asyncHandler(async (req, res) => {
    const { docId } = req.params;
    await sequelize.transaction(async (transaction) => {
        const doc = await Documents.findByPk(docId, { transaction });
        if (!doc) {
            const error = new Error("Document does not exist");
            error.statusCode = 404;
            throw error;
        }
        if (!(await findTripMember(req.user.id, doc.tripId, transaction))) {
            const error = new Error("Not authorized");
            error.statusCode = 403;
            throw error;
        }

        const tripMember = await TripMembers.findOne({
            where: {
                userId: req.user.id,
                tripId: doc.tripId,
            },
            transaction,
        });
        if (doc.userId !== req.user.id && tripMember.role !== "admin") {
            const error = new Error(
                "Forbidden: Only uploader or trip admin can delete",
            );
            error.statusCode = 403;
            throw error;
        }
        const cloudinaryAsset = getCloudinaryAsset(doc.fileUrl);
        if (cloudinaryAsset) {
            await cloudinary.uploader.destroy(cloudinaryAsset.publicId, {
                resource_type: cloudinaryAsset.resourceType,
            });
        }
        await doc.destroy({ transaction });
    });
    res.status(200).json({ message: "Document deleted successfully" });
});

function getCloudinaryAsset(fileUrl) {
    try {
        const pathname = new URL(fileUrl).pathname;
        const match = pathname.match(/\/(image|raw|video)\/upload\/(?:v\d+\/)?(.+)$/);
        if (!match) return null;

        const resourceType = match[1];
        let publicId = decodeURIComponent(match[2]);
        if (resourceType !== "raw") {
            publicId = publicId.replace(/\.[^/.]+$/, "");
        }
        return { publicId, resourceType };
    } catch {
        return null;
    }
}
