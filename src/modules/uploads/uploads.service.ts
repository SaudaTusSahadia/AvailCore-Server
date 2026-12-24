import status from "http-status";

import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import type { UploadImageResult } from "./uploads.type";

interface ImgbbResponse {
    success?: boolean;
    data?: {
        url?: string;
        display_url?: string;
        delete_url?: string;
        width?: number;
        height?: number;
        size?: number;
        thumb?: { url?: string };
    };
    error?: { message?: string };
}

/**
 * Uploads an image buffer to ImgBB and returns the hosted URL.
 * Docs: https://api.imgbb.com/ (POST https://api.imgbb.com/1/upload?key=API_KEY)
 */
export async function uploadImageToImgbb(file: Express.Multer.File): Promise<UploadImageResult> {
    if (!file) {
        throw new AppError(status.BAD_REQUEST, "Choose an image file to upload.");
    }
    if (!envVars.IMGBB_API_KEY) {
        throw new AppError(
            status.SERVICE_UNAVAILABLE,
            "Image uploads are not configured. Add IMGBB_API_KEY to the server environment.",
        );
    }

    const form = new FormData();
    form.append("image", file.buffer.toString("base64"));
    form.append("name", `availcore-${Date.now()}`);

    let response: Response;
    try {
        response = await fetch(
            `https://api.imgbb.com/1/upload?key=${encodeURIComponent(envVars.IMGBB_API_KEY)}`,
            {
                method: "POST",
                body: form,
                signal: AbortSignal.timeout(20_000),
            },
        );
    } catch (error) {
        console.error("[imgbb] Upload request failed:", error instanceof Error ? error.message : error);
        throw new AppError(
            status.BAD_GATEWAY,
            "Could not reach ImgBB. Check your connection and try again.",
        );
    }

    let payload: ImgbbResponse;
    try {
        payload = (await response.json()) as ImgbbResponse;
    } catch {
        throw new AppError(status.BAD_GATEWAY, "ImgBB returned an unreadable response.");
    }

    if (!response.ok || !payload.success || !payload.data?.url) {
        const detail = payload.error?.message ? ` (${payload.error.message})` : "";
        console.error("[imgbb] Upload rejected:", response.status, payload.error?.message ?? "");
        throw new AppError(
            status.BAD_GATEWAY,
            `ImgBB could not store the image${detail}. Check IMGBB_API_KEY and try again.`,
        );
    }

    return {
        url: payload.data.url,
        displayUrl: payload.data.display_url ?? payload.data.url,
        deleteUrl: payload.data.delete_url ?? "",
        thumbUrl: payload.data.thumb?.url ?? payload.data.url,
        width: payload.data.width ?? null,
        height: payload.data.height ?? null,
        size: payload.data.size ?? file.size,
        provider: "imgbb",
    };
}
