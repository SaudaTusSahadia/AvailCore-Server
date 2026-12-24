/* eslint-disable @typescript-eslint/no-unused-vars */
import { NextFunction, Request, Response } from "express";
import status from "http-status";
import z from "zod";
import jwt from "jsonwebtoken";

import { envVars } from "../config/env";
import AppError from "../errorHelpers/AppError";
import { handleZodError } from "../errorHelpers/handleZodError";
import { prisma } from "../lib/prisma";
import { deleteFileFromCloudinary } from "../config/cloudinary.config";
import { TErrorResponse, TErrorSources } from "../interfaces/error.interface";

type UploadRequest = Request & {
    file?: { path?: string };
    files?: Array<{ path?: string }> | Record<string, Array<{ path?: string }>>;
};

export const globalErrorHandler = async (err: unknown, req: Request, res: Response, _next: NextFunction) => {
    // Remove any uploaded files when a request fails midway.
    const uploadReq = req as UploadRequest;
    try {
        if (uploadReq.file?.path) {
            await deleteFileFromCloudinary(uploadReq.file.path);
        }
        if (Array.isArray(uploadReq.files) && uploadReq.files.length > 0) {
            await Promise.all(
                uploadReq.files.filter((file) => file.path).map((file) => deleteFileFromCloudinary(file.path as string)),
            );
        }
    } catch (cleanupError) {
        console.error("Failed to clean up uploaded files:", cleanupError);
    }

    let errorSources: TErrorSources[] = [];
    let statusCode: number = status.INTERNAL_SERVER_ERROR;
    let message = "Internal Server Error";
    let stack: string | undefined = undefined;

    const isPrismaKnownError = (error: unknown): error is { code: string; meta?: { target?: unknown; cause?: string } } =>
        typeof error === "object" && error !== null && "code" in error && typeof (error as { code?: unknown }).code === "string" && String((error as { code: string }).code).startsWith("P");

    if (err instanceof z.ZodError) {
        const simplifiedError = handleZodError(err);
        statusCode = simplifiedError.statusCode as number;
        message = simplifiedError.message;
        errorSources = [...simplifiedError.errorSources];
        stack = err.stack;
    } else if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
        stack = err.stack;
        errorSources = [{ path: "", message: err.message }];
    } else if (err instanceof jwt.TokenExpiredError) {
        statusCode = status.UNAUTHORIZED;
        message = "Your session has expired. Please log in again.";
        errorSources = [{ path: "", message }];
    } else if (err instanceof jwt.JsonWebTokenError) {
        statusCode = status.UNAUTHORIZED;
        message = "Invalid authentication token. Please log in again.";
        errorSources = [{ path: "", message }];
    } else if (isPrismaKnownError(err)) {
        stack = err instanceof Error ? err.stack : undefined;
        if (err.code === "P2002") {
            statusCode = status.CONFLICT;
            const target = Array.isArray(err.meta?.target) ? err.meta.target.join(", ") : "record";
            message = `A record with this ${target} already exists.`;
            errorSources = [{ path: typeof err.meta?.target === "string" ? err.meta.target : "", message }];
        } else if (err.code === "P2025") {
            statusCode = status.NOT_FOUND;
            message = "The requested record was not found.";
            errorSources = [{ path: "", message }];
        } else if (err.code === "P2003") {
            statusCode = status.BAD_REQUEST;
            message = "This record is still referenced by other data and cannot be changed.";
            errorSources = [{ path: "", message }];
        } else {
            statusCode = status.BAD_REQUEST;
            message = "The database rejected this request.";
            errorSources = [{ path: "", message }];
        }
    } else if (err instanceof SyntaxError && "status" in err && (err as { status?: number }).status === 400) {
        statusCode = status.BAD_REQUEST;
        message = "Malformed JSON in the request body.";
        errorSources = [{ path: "", message }];
    } else if (err instanceof Error) {
        statusCode = status.INTERNAL_SERVER_ERROR;
        message = err.message || "Internal Server Error";
        stack = err.stack;
        errorSources = [{ path: "", message }];
    }

    // Touch prisma so the import is retained for future PrismaClientInitializationError handling.
    void prisma;

    // Keep logs readable: unexpected 5xx errors include the stack, expected 4xx errors are one line.
    if (statusCode >= 500) {
        console.error("[error]", statusCode, message, err);
    } else if (envVars.NODE_ENV === "development") {
        console.warn(`[error] ${statusCode} ${message} (${req.method} ${req.originalUrl})`);
    }

    const errorResponse: TErrorResponse = {
        success: false,
        message,
        errorSources,
        ...(envVars.NODE_ENV === "development"
            ? { error: err, stack }
            : {}),
    };

    res.status(statusCode).json(errorResponse);
};
