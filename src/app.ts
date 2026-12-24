import express, { Application, NextFunction, Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { toNodeHandler } from "better-auth/node";
import status from "http-status";

import { indexRouter } from "./index";
import { envVars } from "./config/env";
import AppError from "./errorHelpers/AppError";
import { auth } from "./lib/auth";
import { globalErrorHandler } from "./middleware/globalErrorHandler";

const app: Application = express();

// Behind Vercel / a reverse proxy the client IP is in X-Forwarded-For.
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Security headers
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
);

// CORS
const allowedOrigins = Array.from(
    new Set(
        [envVars.CLIENT_URL, envVars.FRONTEND_URL, "http://localhost:3000", "http://127.0.0.1:3000"].filter(
            Boolean,
        ),
    ),
);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) return callback(null, true);
            const isAllowed =
                allowedOrigins.includes(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);
            if (isAllowed) return callback(null, true);
            return callback(new Error(`Origin ${origin} not allowed by CORS`));
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "Cookie", "X-AvailCore-Signature", "Stripe-Signature"],
        exposedHeaders: ["Set-Cookie"],
    }),
);

app.use(cookieParser());

// Rate limiting (disabled in tests so end-to-end suites can run freely).
const skipLimiter = () => envVars.NODE_ENV === "test";
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 1000,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: skipLimiter,
    message: { success: false, message: "Too many requests. Please wait a few minutes and try again." },
});
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 150,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: skipLimiter,
    message: { success: false, message: "Too many sign-in attempts. Please wait a few minutes and try again." },
});
app.use("/api", apiLimiter);
app.use("/api/v1/auth", authLimiter);

// Better Auth handler (must be mounted before express.json so it can read the raw body).
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Root / health check
app.get("/", (_req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "AvailCore API is running successfully",
        service: "AvailCore Home-Service Booking API",
        version: "1.0.0",
        environment: envVars.NODE_ENV,
        docs: "/api/v1/health",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
    });
});

// Versioned API
app.use("/api/v1", indexRouter);

// 404
app.use((req: Request, _res: Response, next: NextFunction) => {
    next(new AppError(status.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`));
});

// Central error handler
app.use(globalErrorHandler);

export default app;
