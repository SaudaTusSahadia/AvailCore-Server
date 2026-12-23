import { betterAuth } from "better-auth";

import { prismaAdapter } from "better-auth/adapters/prisma";

import { admin, jwt } from "better-auth/plugins";

import { prisma } from "./prisma";

const isProduction = process.env.NODE_ENV === "production";

export const auth = betterAuth({
    appName: "AvailCore",

    baseURL: process.env.BETTER_AUTH_URL,

    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),

    trustedOrigins: [
        process.env.CLIENT_URL!,
    ],

    emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
    },

    user: {
        additionalFields: {
            appRole: {
                type: "string",
                required: false,
                defaultValue: "CUSTOMER",
                input: false,
            },
        },
    },

    session: {
        cookieCache: {
            enabled: true,
            maxAge: 5 * 60,
        },
    },

    advanced: {
        cookiePrefix: "availcore",

        useSecureCookies: isProduction,

        defaultCookieAttributes: {
            sameSite: isProduction ? "none" : "lax",
            secure: isProduction,
            httpOnly: true,
        },
    },

    plugins: [
        admin(),
        jwt(),
    ],
});