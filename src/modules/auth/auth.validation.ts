import { z } from "zod";

const email = z
    .string({ error: "Enter your email address." })
    .trim()
    .min(1, "Enter your email address.")
    .max(254, "That email address is too long.")
    .email("That doesn't look like a valid email address.")
    .transform((value) => value.toLowerCase());

const password = z
    .string({ error: "Enter your password." })
    .min(8, "Use at least 8 characters.")
    .max(72, "Keep your password under 72 characters.")
    .regex(/[A-Za-z]/, "Include at least one letter.")
    .regex(/\d/, "Include at least one number.");

const otpCode = z
    .string({ error: "Enter the 6-digit code." })
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code.");

export const registerSchema = z.object({
    body: z.object({
        name: z
            .string({ error: "Enter your full name." })
            .trim()
            .min(2, "Enter your full name.")
            .max(60, "Keep your name under 60 characters.")
            .regex(/^[a-zA-Z\u0980-\u09FF\s.'-]+$/, "Use letters, spaces, apostrophes or hyphens only."),
        email,
        password,
    }),
});

export const loginSchema = z.object({
    body: z.object({
        email,
        password: z.string({ error: "Enter your password." }).min(1, "Enter your password.").max(72),
    }),
});

export const verifyEmailSchema = z.object({
    body: z.object({
        email,
        code: otpCode,
    }),
});

export const resendOtpSchema = z.object({
    body: z.object({ email }),
});

export const demoLoginSchema = z.object({
    body: z.object({
        role: z.enum(["CUSTOMER", "PROVIDER", "ADMIN"], {
            error: "Choose a demo role: CUSTOMER, PROVIDER or ADMIN.",
        }),
    }),
});

export const verifyTotpSchema = z.object({
    body: z.object({
        code: z
            .string({ error: "Enter the 6-digit code from your authenticator app." })
            .trim()
            .regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app."),
        // Short-lived token returned by POST /auth/login when 2FA is enabled.
        pendingToken: z
            .string({ error: "Your sign-in attempt has expired. Please log in again." })
            .trim()
            .min(1, "Your sign-in attempt has expired. Please log in again."),
    }),
});

export const forgotPasswordSchema = z.object({
    body: z.object({ email }),
});

export const verifyResetOtpSchema = z.object({
    body: z.object({
        email,
        otp: otpCode,
    }),
});

export const resetPasswordSchema = z.object({
    body: z.object({
        email,
        otp: otpCode,
        newPassword: password,
    }),
});
