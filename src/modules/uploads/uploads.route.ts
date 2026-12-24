import { Router, type NextFunction, type Request, type Response } from "express";
import multer from "multer";
import status from "http-status";

import AppError from "../../errorHelpers/AppError";
import { checkAuth, denyReadOnly } from "../../middleware/checkAuth";
import { uploadsController } from "./uploads.controller";

const ALLOWED_MIME_TYPES = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/avif",
]);

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE, files: 1 },
    fileFilter: (_req, file, callback) => {
        if (!ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase())) {
            callback(
                new AppError(
                    status.BAD_REQUEST,
                    "Upload a JPG, PNG, WebP, GIF or AVIF image.",
                ),
            );
            return;
        }
        callback(null, true);
    },
});

function singleImage(req: Request, res: Response, next: NextFunction) {
    upload.single("image")(req, res, (error: unknown) => {
        if (!error) return next();
        if (error instanceof AppError) return next(error);
        if (error instanceof multer.MulterError) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return next(new AppError(status.BAD_REQUEST, "Image must be 5 MB or smaller."));
            }
            if (error.code === "LIMIT_UNEXPECTED_FILE") {
                return next(new AppError(status.BAD_REQUEST, "Attach one image using the 'image' field."));
            }
            return next(new AppError(status.BAD_REQUEST, error.message));
        }
        return next(error);
    });
}

const router = Router();

router.post("/image", checkAuth(), denyReadOnly, singleImage, uploadsController.image);

export const uploadsRouter = router;
