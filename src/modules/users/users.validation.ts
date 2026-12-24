import { z } from "zod";

const imageField = z
    .string()
    .trim()
    .max(500, "Keep the image URL under 500 characters.")
    .refine((value) => value === "" || /^https?:\/\//.test(value) || value.startsWith("/"), {
        message: "Use a full https:// image URL or a local path starting with /.",
    });

const totpCode = z
    .string({ error: "Enter the 6-digit code." })
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app.");

export const updateProfileSchema = z.object({
    body: z.object({
        name: z
            .string()
            .trim()
            .min(2, "Enter your full name.")
            .max(60, "Keep your name under 60 characters.")
            .optional(),
        phone: z
            .string()
            .trim()
            .max(20, "Keep the phone number under 20 characters.")
            .refine((value) => value === "" || /^[+0-9()\-\s]{7,20}$/.test(value), {
                message: "Use a valid phone number, like +880 1712-345678.",
            })
            .optional(),
        address: z.string().trim().max(240, "Keep the address under 240 characters.").optional(),
        image: imageField.optional(),
    }),
});

export const changePasswordSchema = z.object({
    body: z.object({
        currentPassword: z.string({ error: "Enter your current password." }).min(1, "Enter your current password."),
        newPassword: z
            .string({ error: "Enter a new password." })
            .min(8, "Use at least 8 characters.")
            .max(72, "Keep your password under 72 characters.")
            .regex(/[A-Za-z]/, "Include at least one letter.")
            .regex(/\d/, "Include at least one number."),
    }),
});

export const totpCodeSchema = z.object({
    body: z.object({ code: totpCode }),
});
