import crypto from "node:crypto";
import status from "http-status";
import type { PrismaClient, Prisma } from "../../generated/prisma/client";
import { envVars } from "../config/env";
import AppError from "../errorHelpers/AppError";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export type OtpPurpose = "EMAIL" | "RESET";

export function otpKey(purpose: OtpPurpose, email: string): string {
    return `${purpose}:${email.trim().toLowerCase()}`;
}

export function generateOtpCode(): string {
    return String(crypto.randomInt(100000, 1000000));
}

/** Creates (or replaces) an OTP for the given purpose + email. Returns the 6-digit code. */
export async function issueOtp(db: DbClient, purpose: OtpPurpose, email: string): Promise<string> {
    const code = generateOtpCode();
    const key = otpKey(purpose, email);
    const expiresAt = new Date(Date.now() + envVars.OTP_EXPIRES_MINUTES * 60 * 1000);
    await db.otp.upsert({
        where: { key },
        create: { key, code, purpose, expiresAt },
        update: { code, purpose, expiresAt },
    });
    return code;
}

/** Validates an OTP without consuming it. Throws a readable error when invalid. */
export async function assertOtp(
    db: DbClient,
    purpose: OtpPurpose,
    email: string,
    code: string,
): Promise<{ key: string }> {
    const key = otpKey(purpose, email);
    const record = await db.otp.findUnique({ where: { key } });
    const invalidMessage =
        purpose === "RESET"
            ? "That reset code is incorrect or has expired."
            : "That verification code is incorrect or has expired.";

    if (!record || record.code !== code.trim() || record.expiresAt.getTime() < Date.now()) {
        throw new AppError(status.BAD_REQUEST, invalidMessage);
    }
    return { key };
}

export async function consumeOtp(db: DbClient, key: string): Promise<void> {
    await db.otp.deleteMany({ where: { key } });
}
