import multer from "multer";
import cloudinaryStorage from "multer-storage-cloudinary";
import cloudinary from "./cloudinary.js";

const storage = new cloudinaryStorage({
    cloudinary,
    params: {
        folder: "trip-photos",
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
    },
});

const uploadTripPhoto = multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype)) {
            const error = new Error("Only JPG, PNG, WEBP, and GIF images are allowed");
            error.statusCode = 400;
            return callback(error);
        }
        return callback(null, true);
    },
});

export default uploadTripPhoto;