import multer from "multer";
import cloudinaryStorage from "multer-storage-cloudinary";
import cloudinary from "./cloudinary.js";

const storage = new cloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: "documents",
        resource_type: "auto",
        allowed_formats: ["jpg", "jpeg", "png", "pdf", "doc", "docx"]
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 20 * 1024 * 1024 },
});

export default upload;