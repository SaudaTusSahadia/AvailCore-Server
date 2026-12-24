import dotenv from "dotenv";

dotenv.config();

const optional = (key: string, fallback = ""): string => {
    const value = process.env[key];
    return value !== undefined && value.trim() !== "" ? value.trim() : fallback;
};

const optionalNumber = (key: string, fallback: number): number => {
    const parsed = Number(optional(key, String(fallback)));
    return Number.isFinite(parsed) ? parsed : fallback;
};

const required = (key: string): string => {
    const value = process.env[key];
    if (!value || value.trim() === "") {
        throw new Error(`Environment variable ${key} is required but not set in .env file.`);
    }
    return value.trim();
};

const clientUrl = optional("CLIENT_URL", "http://localhost:3000");
const betterAuthSecret = optional("BETTER_AUTH_SECRET", "availcore-better-auth-dev-secret-change-me");

export const envVars = {
    NODE_ENV: optional("NODE_ENV", "development"),
    PORT: optional("PORT", "5000"),
    DATABASE_URL: required("DATABASE_URL"),

    // URLs
    CLIENT_URL: clientUrl,
    FRONTEND_URL: optional("FRONTEND_URL", clientUrl),
    BETTER_AUTH_URL: optional("BETTER_AUTH_URL", "http://localhost:5000"),
    BETTER_AUTH_SECRET: betterAuthSecret,

    // AvailCore JWTs (access + refresh cookie session)
    ACCESS_TOKEN_SECRET: optional("ACCESS_TOKEN_SECRET", betterAuthSecret),
    REFRESH_TOKEN_SECRET: optional("REFRESH_TOKEN_SECRET", `${betterAuthSecret}-refresh`),
    ACCESS_TOKEN_EXPIRES_IN: optional("ACCESS_TOKEN_EXPIRES_IN", "1d"),
    REFRESH_TOKEN_EXPIRES_IN: optional("REFRESH_TOKEN_EXPIRES_IN", "7d"),

    // Better Auth session hints
    BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN: optional("BETTER_AUTH_SESSION_TOKEN_EXPIRES_IN", "1d"),
    BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE: optional("BETTER_AUTH_SESSION_TOKEN_UPDATE_AGE", "1d"),

    // OTP / 2FA
    OTP_EXPIRES_MINUTES: optionalNumber("OTP_EXPIRES_MINUTES", 10),
    TOTP_PENDING_EXPIRES_MINUTES: optionalNumber("TOTP_PENDING_EXPIRES_MINUTES", 5),

    // Demo login credentials (POST /auth/demo-login signs in with these server-side)
    DEMO_AUTH: {
        ADMIN_EMAIL: optional("DEMO_ADMIN_EMAIL"),
        ADMIN_PASSWORD: optional("DEMO_ADMIN_PASSWORD"),
        PROVIDER_EMAIL: optional("DEMO_PROVIDER_EMAIL"),
        PROVIDER_PASSWORD: optional("DEMO_PROVIDER_PASSWORD"),
        CUSTOMER_EMAIL: optional("DEMO_CUSTOMER_EMAIL"),
        CUSTOMER_PASSWORD: optional("DEMO_CUSTOMER_PASSWORD"),
    },

    // Stripe payments (PaymentIntents; no webhook required). Without STRIPE_SECRET_KEY the
    // API falls back to the signed simulated checkout + webhook flow for local demos.
    STRIPE_SECRET_KEY: optional("STRIPE_SECRET_KEY"),
    STRIPE_PUBLISHABLE_KEY: optional("STRIPE_PUBLISHABLE_KEY"),
    STRIPE_CURRENCY: optional("STRIPE_CURRENCY", "bdt").toLowerCase(),
    STRIPE_WEBHOOK_SECRET: optional("STRIPE_WEBHOOK_SECRET", "whsec_availcore_demo_secret"),

    // ImgBB image hosting (service + profile image uploads)
    IMGBB_API_KEY: optional("IMGBB_API_KEY"),

    // Google OAuth (optional in local demo)
    GOOGLE_CLIENT_ID: optional("GOOGLE_CLIENT_ID"),
    GOOGLE_CLIENT_SECRET: optional("GOOGLE_CLIENT_SECRET"),
    GOOGLE_CALLBACK_URL: optional("GOOGLE_CALLBACK_URL", "http://localhost:5000/api/v1/auth/google/callback"),

    // Email (optional: demo inbox codes are returned in API responses)
    EMAIL_SENDER: {
        SMTP_USER: optional("EMAIL_SENDER_SMTP_USER"),
        SMTP_PASS: optional("EMAIL_SENDER_SMTP_PASS"),
        SMTP_HOST: optional("EMAIL_SENDER_SMTP_HOST", "smtp.gmail.com"),
        SMTP_PORT: optional("EMAIL_SENDER_SMTP_PORT", "465"),
        SMTP_FROM: optional("EMAIL_SENDER_SMTP_FROM"),
    },

    // Cloudinary (optional image hosting)
    CLOUDINARY: {
        CLOUDINARY_CLOUD_NAME: optional("CLOUDINARY_CLOUD_NAME"),
        CLOUDINARY_API_KEY: optional("CLOUDINARY_API_KEY"),
        CLOUDINARY_API_SECRET: optional("CLOUDINARY_API_SECRET"),
    },

    // AI assistant (optional; deterministic rules handle common requests without tokens)
    OpenRouter_API_KEY: optional("OpenRouter_API_KEY"),
    CHAT_AI_MODEL: optional("CHAT_AI_MODEL", "openai/gpt-oss-20b:free"),
};

export type EnvConfig = typeof envVars;
