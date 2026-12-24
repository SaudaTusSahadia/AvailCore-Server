import { Response } from "express";
import type { User } from "../../generated/prisma/client";
import { tokenUtils } from "./token";
import { cookieUtils } from "./cookie";
import { envVars } from "../config/env";

/** Issues the AvailCore session cookies (access + refresh JWT) for a signed-in user. */
export function issueSession(res: Response, user: Pick<User, "id" | "appRole" | "email" | "name">) {
    const payload = {
        userId: user.id,
        role: user.appRole,
        email: user.email,
        name: user.name,
        tokenType: "access",
    };
    const accessToken = tokenUtils.createAccessToken(payload);
    const refreshToken = tokenUtils.createRefreshToken({ userId: user.id, tokenType: "refresh" });
    tokenUtils.setAccessTokenCookie(res, accessToken);
    tokenUtils.setRefreshTokenCookie(res, refreshToken);
    return { accessToken, refreshToken };
}

export function clearSession(res: Response) {
    tokenUtils.clearAuthCookies(res);
}

/** Reads the configured refresh cookie name so CORS / clients know what to expect. */
export const sessionCookieNames = ["accessToken", "refreshToken"] as const;

export const cookieOptions = () => tokenUtils.baseCookieOptions;

export const secureCookiesEnabled = envVars.NODE_ENV === "production";

export { cookieUtils };
