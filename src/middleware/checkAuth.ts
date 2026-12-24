import { NextFunction, Request, Response } from "express";
import status from "http-status";

import { envVars } from "../config/env";
import AppError from "../errorHelpers/AppError";
import { prisma } from "../lib/prisma";
import { jwtUtils } from "../utils/jwt";
import { cookieUtils } from "../utils/cookie";
import type { AppRole } from "../../generated/prisma/enums";

export interface AuthUser {
    userId: string;
    role: AppRole;
    email: string;
    name: string;
    /** Demo admin accounts can read everything but every mutation is rejected. */
    readOnly: boolean;
}

declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

interface AccessTokenPayload {
    userId: string;
    role?: AppRole;
    email?: string;
    tokenType?: string;
}

/**
 * Authentication + authorization middleware.
 *
 * PRIMARY AUTH  → JWT access token (httpOnly cookie: "accessToken")
 *   • Issued by /api/v1/auth/* on every successful sign-in method.
 *
 * The account is always re-read from the database so blocks, role changes and
 * deletions take effect on the very next request.
 */
/**
 * Rejects mutations from read-only demo admin sessions (every non-GET request
 * made by a `readOnly` account). Must run after `checkAuth`.
 */
export const denyReadOnly = (req: Request, _res: Response, next: NextFunction) => {
    if (req.user?.readOnly) {
        return next(
            new AppError(
                status.FORBIDDEN,
                "Demo admin is read-only. Sign in with the full-access admin account to make changes.",
            ),
        );
    }
    return next();
};

export function extractAccessToken(req: Request): string | undefined {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        const bearer = authHeader.slice(7).trim();
        if (bearer) return bearer;
    }
    return cookieUtils.getCookie(req, "accessToken");
}

export const checkAuth =
    (...allowedRoles: AppRole[]) =>
    async (req: Request, _res: Response, next: NextFunction) => {
        try {
            const accessToken = extractAccessToken(req);

            if (!accessToken) {
                throw new AppError(status.UNAUTHORIZED, "Unauthorized access! Please log in to continue.");
            }

            const verifiedToken = jwtUtils.vefifyToken(accessToken, envVars.ACCESS_TOKEN_SECRET);

            if (!verifiedToken.success || !verifiedToken.data) {
                throw new AppError(status.UNAUTHORIZED, "Unauthorized access! Access token is invalid or expired.");
            }

            const payload = verifiedToken.data as AccessTokenPayload;

            if (!payload.userId || (payload.tokenType && payload.tokenType !== "access")) {
                throw new AppError(status.UNAUTHORIZED, "Unauthorized access! Access token is invalid or expired.");
            }

            const user = await prisma.user.findUnique({
                where: { id: payload.userId },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    appRole: true,
                    banned: true,
                    readOnly: true,
                },
            });

            if (!user) {
                throw new AppError(status.UNAUTHORIZED, "Unauthorized access! User account not found.");
            }

            if (user.banned) {
                throw new AppError(
                    status.FORBIDDEN,
                    "This account has been blocked. Contact support@availcore.com for help.",
                );
            }

            if (allowedRoles.length > 0 && !allowedRoles.includes(user.appRole)) {
                throw new AppError(
                    status.FORBIDDEN,
                    `Forbidden! This resource requires one of: [${allowedRoles.join(", ")}].`,
                );
            }

            req.user = {
                userId: user.id,
                role: user.appRole,
                email: user.email,
                name: user.name,
                readOnly: user.readOnly,
            };

            next();
        } catch (error: unknown) {
            next(error);
        }
    };
