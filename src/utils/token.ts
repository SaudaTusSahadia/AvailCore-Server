import { JwtPayload, SignOptions } from "jsonwebtoken";
import { Response } from "express";
import { jwtUtils } from "./jwt";
import { envVars } from "../config/env";
import { cookieUtils } from "./cookie";

const isProd = envVars.NODE_ENV === "production";

const baseCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? ("none" as const) : ("lax" as const),
    path: "/",
};

const createAccessToken = (payload: JwtPayload) => {
    return jwtUtils.createToken(payload, envVars.ACCESS_TOKEN_SECRET, {
        expiresIn: envVars.ACCESS_TOKEN_EXPIRES_IN,
    } as SignOptions);
};

const createRefreshToken = (payload: JwtPayload) => {
    return jwtUtils.createToken(payload, envVars.REFRESH_TOKEN_SECRET, {
        expiresIn: envVars.REFRESH_TOKEN_EXPIRES_IN,
    } as SignOptions);
};

const setAccessTokenCookie = (res: Response, token: string) => {
    cookieUtils.setCookie(res, "accessToken", token, {
        ...baseCookieOptions,
        maxAge: 60 * 60 * 24 * 1000, // 1 day
    });
};

const setRefreshTokenCookie = (res: Response, token: string) => {
    cookieUtils.setCookie(res, "refreshToken", token, {
        ...baseCookieOptions,
        maxAge: 60 * 60 * 24 * 7 * 1000, // 7 days
    });
};

const setBetterAuthSessionCookie = (res: Response, token: string) => {
    cookieUtils.setCookie(res, cookieUtils.betterAuthSessionCookieName, token, {
        ...baseCookieOptions,
        maxAge: 60 * 60 * 24 * 1000, // 1 day
    });
};

const clearAuthCookies = (res: Response) => {
    const options = { ...baseCookieOptions };
    cookieUtils.clearCookie(res, "accessToken", options);
    cookieUtils.clearCookie(res, "refreshToken", options);
    cookieUtils.clearCookie(res, cookieUtils.betterAuthSessionCookieName, options);
};

export const tokenUtils = {
    createAccessToken,
    createRefreshToken,
    setAccessTokenCookie,
    setRefreshTokenCookie,
    setBetterAuthSessionCookie,
    clearAuthCookies,
    baseCookieOptions,
};
