import { NextFunction, Request, Response } from "express";

import { envVars } from "../config/env";
import { prisma } from "../lib/prisma";
import { cookieUtils } from "../utils/cookie";
import { jwtUtils } from "../utils/jwt";
import type { AppRole } from "../../generated/prisma/enums";

interface AccessTokenPayload {
    userId?: string;
    tokenType?: string;
}

/**
 * Populates `req.user` when a valid access-token cookie is present, but never
 * rejects the request. Used by public endpoints that behave differently for
 * signed-in users (for example, the chat assistant's guest quota).
 */
export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
    try {
        const accessToken = cookieUtils.getCookie(req, "accessToken");
        if (!accessToken) return next();

        const verifiedToken = jwtUtils.vefifyToken(accessToken, envVars.ACCESS_TOKEN_SECRET);
        if (!verifiedToken.success || !verifiedToken.data) return next();

        const payload = verifiedToken.data as AccessTokenPayload;
        if (!payload.userId || (payload.tokenType && payload.tokenType !== "access")) return next();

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

        if (!user || user.banned) return next();

        req.user = {
            userId: user.id,
            role: user.appRole as AppRole,
            email: user.email,
            name: user.name,
            readOnly: user.readOnly,
        };

        return next();
    } catch {
        // Public endpoint: an invalid session simply behaves like a guest.
        return next();
    }
};
