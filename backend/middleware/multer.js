import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
});

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => {
        const isVideo = file.mimetype.startsWith("video/");

        if (isVideo) {
            return {
                folder: "marqato/videos",
                resource_type: "video",
                allowed_formats: ["mp4", "mov", "avi", "webm", "mkv", "m4v", "3gp"],
            };
        }

        return {
            folder: "marqato",
            resource_type: "image",
            allowed_formats: ["jpg", "jpeg", "png", "webp", "jfif", "gif", "avif", "heic", "heif"],
            // Shrink big phone photos once, at upload time.
            transformation: [
                {
                    width: 2000,
                    height: 2000,
                    crop: "limit",
                    quality: "auto:good",
                },
            ],
        };
    },
});

<<<<<<< HEAD
const fileFilter = (req, file, cb) => {
    const ok =
        file.mimetype.startsWith("image/") ||
        file.mimetype.startsWith("video/");

    if (!ok) {
        return cb(new Error("Only image and video files are allowed"));
    }

    cb(null, true);
};

=======
// Admin uploads (product photos/videos, site images)
>>>>>>> 5c857f1
const upload = multer({
    storage: storage,
    fileFilter,
    limits: { fileSize: 100 * 1024 * 1024 },
});

// Customer payment proof: one small image only
const imageOnly = (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) return cb(null, true);
    const error = new Error("Only image files are allowed for the payment screenshot.");
    error.status = 400;
    cb(error);
};

export const proofUpload = multer({
    storage: storage,
    limits: { fileSize: 8 * 1024 * 1024, files: 1 },
    fileFilter: imageOnly,
});

export default upload;