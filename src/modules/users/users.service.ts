import status from "http-status";

import { prisma } from "../../lib/prisma";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { hashPassword, verifyPassword } from "../../utils/password";
import { buildOtpauthUrl, generateTotpSecret, verifyTotp } from "../../utils/totp";
import { toPublicUser } from "../../utils/mappers";
import type {
    ChangePasswordBody,
    TotpSetupResult,
    UpdateProfileBody,
} from "./users.type";

async function requireActiveUser(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(status.NOT_FOUND, "Account not found.");
    if (user.banned) {
        throw new AppError(
            status.FORBIDDEN,
            "This account has been blocked. Contact support@availcore.com for help.",
        );
    }
    return user;
}

const getMe = async (userId: string) => {
    const user = await requireActiveUser(userId);
    return toPublicUser(user);
};

const updateProfile = async (userId: string, input: UpdateProfileBody) => {
    await requireActiveUser(userId);
    const data: { name?: string; phone?: string; address?: string; image?: string | null } = {};
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.phone !== undefined) data.phone = input.phone.trim();
    if (input.address !== undefined) data.address = input.address.trim();
    if (input.image !== undefined) data.image = input.image.trim() || null;

    const updated = await prisma.user.update({ where: { id: userId }, data });
    return toPublicUser(updated);
};

const changePassword = async (userId: string, input: ChangePasswordBody) => {
    await requireActiveUser(userId);
    const account = await prisma.account.findFirst({
        where: { userId, providerId: "credential" },
    });
    const matches = await verifyPassword(input.currentPassword, account?.password);
    if (!account || !matches) {
        throw new AppError(status.BAD_REQUEST, "Your current password is incorrect.");
    }
    if (input.currentPassword === input.newPassword) {
        throw new AppError(
            status.BAD_REQUEST,
            "Choose a new password that is different from your current one.",
        );
    }

    const passwordHash = await hashPassword(input.newPassword);
    await prisma.account.update({ where: { id: account.id }, data: { password: passwordHash } });
    return { success: true };
};

const beginTotpSetup = async (userId: string): Promise<TotpSetupResult> => {
    const user = await requireActiveUser(userId);
    if (user.twoFactorEnabled) {
        throw new AppError(status.BAD_REQUEST, "Two-factor authentication is already on.");
    }

    const secret = generateTotpSecret();
    const expiresAt = new Date(Date.now() + envVars.TOTP_PENDING_EXPIRES_MINUTES * 60 * 1000);
    await prisma.user.update({
        where: { id: userId },
        data: { totpPendingSecret: secret, totpPendingExpiresAt: expiresAt },
    });

    return {
        secret,
        otpauthUrl: buildOtpauthUrl(secret, user.email),
        issuer: "AvailCore",
        account: user.email,
    };
};

const confirmTotpSetup = async (userId: string, code: string) => {
    const user = await requireActiveUser(userId);
    if (user.twoFactorEnabled) {
        throw new AppError(status.BAD_REQUEST, "Two-factor authentication is already on.");
    }
    if (
        !user.totpPendingSecret ||
        !user.totpPendingExpiresAt ||
        user.totpPendingExpiresAt.getTime() < Date.now()
    ) {
        throw new AppError(status.BAD_REQUEST, "Your setup session has expired. Start again.");
    }
    if (!verifyTotp(user.totpPendingSecret, code)) {
        throw new AppError(
            status.BAD_REQUEST,
            "That code did not match. Check your authenticator and try again.",
        );
    }

    const updated = await prisma.user.update({
        where: { id: userId },
        data: {
            twoFactorEnabled: true,
            totpSecret: user.totpPendingSecret,
            totpPendingSecret: null,
            totpPendingExpiresAt: null,
        },
    });
    return toPublicUser(updated);
};

const disableTotp = async (userId: string, code: string) => {
    const user = await requireActiveUser(userId);
    if (!user.twoFactorEnabled || !user.totpSecret) {
        throw new AppError(status.BAD_REQUEST, "Two-factor authentication is already off.");
    }
    if (!verifyTotp(user.totpSecret, code)) {
        throw new AppError(status.BAD_REQUEST, "That code is not valid. Try again.");
    }

    const updated = await prisma.user.update({
        where: { id: userId },
        data: {
            twoFactorEnabled: false,
            totpSecret: null,
            totpPendingSecret: null,
            totpPendingExpiresAt: null,
        },
    });
    return toPublicUser(updated);
};

export const usersService = {
    getMe,
    updateProfile,
    changePassword,
    beginTotpSetup,
    confirmTotpSetup,
    disableTotp,
};
