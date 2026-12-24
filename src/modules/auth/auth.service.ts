import status from "http-status";
import type { JwtPayload } from "jsonwebtoken";

import { prisma } from "../../lib/prisma";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { jwtUtils } from "../../utils/jwt";
import { hashPassword, verifyPassword } from "../../utils/password";
import { assertOtp, consumeOtp, issueOtp } from "../../utils/otp";
import { verifyTotp } from "../../utils/totp";
import { toPublicUser } from "../../utils/mappers";
import { shortId } from "../../utils/refs";
import { exposesDevCode, sendMail } from "../../utils/mailer";
import { passwordResetEmailTemplate, verificationEmailTemplate } from "../../utils/emailTemplates";
import type { LoginResultDTO } from "../../interfaces/domain.interface";
import type {
    DemoLoginBody,
    ForgotPasswordBody,
    ForgotPasswordResult,
    LoginBody,
    RegisterBody,
    RegisterResult,
    ResetPasswordBody,
    VerifyEmailBody,
    VerifyResetOtpBody,
    VerifyTotpBody,
} from "./auth.type";

const demoCredentials = (role: DemoLoginBody["role"]): { email: string; password: string } => {
    const demo = envVars.DEMO_AUTH;
    if (role === "ADMIN") return { email: demo.ADMIN_EMAIL, password: demo.ADMIN_PASSWORD };
    if (role === "PROVIDER") return { email: demo.PROVIDER_EMAIL, password: demo.PROVIDER_PASSWORD };
    return { email: demo.CUSTOMER_EMAIL, password: demo.CUSTOMER_PASSWORD };
};

const GOOGLE_DEMO_EMAIL = "arif.mahmud@gmail.com";

const findUserByEmail = (email: string) =>
    prisma.user.findFirst({
        where: { email: { equals: email.trim().toLowerCase(), mode: "insensitive" } },
    });

const sendVerificationCode = (email: string, name: string | undefined, code: string) =>
    sendMail({
        to: email,
        ...verificationEmailTemplate({ name, code, expiresMinutes: envVars.OTP_EXPIRES_MINUTES }),
    });

const sendPasswordResetCode = (email: string, name: string | undefined, code: string) =>
    sendMail({
        to: email,
        ...passwordResetEmailTemplate({ name, code, expiresMinutes: envVars.OTP_EXPIRES_MINUTES }),
    });

const register = async (input: RegisterBody): Promise<RegisterResult> => {
    const email = input.email.trim().toLowerCase();
    const existing = await findUserByEmail(email);
    if (existing) {
        throw new AppError(
            status.CONFLICT,
            "An account with this email already exists. Try signing in instead.",
        );
    }

    const name = input.name.trim();
    const passwordHash = await hashPassword(input.password);
    const userId = shortId("u");
    const accountId = shortId("acc");

    const user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
            data: {
                id: userId,
                name,
                email,
                emailVerified: false,
                appRole: "CUSTOMER", // New registrations are always customers.
                role: "user",
                accounts: {
                    create: {
                        id: accountId,
                        accountId: userId,
                        providerId: "credential",
                        password: passwordHash,
                    },
                },
            },
        });
        // Return value is not used inside the closure; OTP is issued after commit.
        return created;
    });

    const code = await issueOtp(prisma, "EMAIL", email);
    const delivery = await sendVerificationCode(email, user.name, code);
    return { user: toPublicUser(user), code: exposesDevCode(delivery) ? code : "", delivered: delivery.delivered };
};

const resendVerificationOtp = async (emailInput: string): Promise<{ code: string; delivered: boolean }> => {
    const email = emailInput.trim().toLowerCase();
    const user = await findUserByEmail(email);
    if (!user) return { code: "", delivered: false };
    const code = await issueOtp(prisma, "EMAIL", email);
    const delivery = await sendVerificationCode(email, user.name, code);
    return { code: exposesDevCode(delivery) ? code : "", delivered: delivery.delivered };
};

const verifyEmail = async (input: VerifyEmailBody) => {
    const email = input.email.trim().toLowerCase();
    const { key } = await assertOtp(prisma, "EMAIL", email, input.code);
    const user = await findUserByEmail(email);
    if (!user) throw new AppError(status.NOT_FOUND, "Account not found.");
    if (user.banned) {
        throw new AppError(
            status.FORBIDDEN,
            "This account has been blocked. Contact support@availcore.com for help.",
        );
    }

    const updated = await prisma.$transaction(async (tx) => {
        const next = await tx.user.update({
            where: { id: user.id },
            data: { emailVerified: true },
        });
        await consumeOtp(tx, key);
        return next;
    });

    return { user: toPublicUser(updated) };
};

const createPendingToken = (userId: string): { pendingToken: string; expiresAt: string } => {
    const pendingToken = jwtUtils.createToken(
        { userId, tokenType: "2fa" },
        envVars.ACCESS_TOKEN_SECRET,
        { expiresIn: `${envVars.TOTP_PENDING_EXPIRES_MINUTES}m` },
    );
    const expiresAt = new Date(
        Date.now() + envVars.TOTP_PENDING_EXPIRES_MINUTES * 60 * 1000,
    ).toISOString();
    return { pendingToken, expiresAt };
};

const login = async (input: LoginBody): Promise<LoginResultDTO> => {
    const email = input.email.trim().toLowerCase();
    const user = await prisma.user.findFirst({
        where: { email: { equals: email, mode: "insensitive" } },
        include: { accounts: { where: { providerId: "credential" } } },
    });

    const credential = user?.accounts[0];
    const passwordOk = user ? await verifyPassword(input.password, credential?.password) : false;
    if (!user || !passwordOk) {
        throw new AppError(status.UNAUTHORIZED, "Incorrect email or password. Please try again.");
    }

    if (user.banned) {
        throw new AppError(
            status.FORBIDDEN,
            "This account has been blocked. Contact support@availcore.com for help.",
        );
    }

    if (!user.emailVerified) {
        const code = await issueOtp(prisma, "EMAIL", email);
        const delivery = await sendVerificationCode(email, user.name, code);
        return {
            status: "unverified",
            user: toPublicUser(user),
            code: exposesDevCode(delivery) ? code : "",
            delivered: delivery.delivered,
        };
    }

    if (user.twoFactorEnabled) {
        const { pendingToken, expiresAt } = createPendingToken(user.id);
        return {
            status: "two-factor",
            user: toPublicUser(user),
            pendingToken,
            expiresAt,
        };
    }

    return { status: "ok", user: toPublicUser(user) };
};

const demoLogin = async (role: DemoLoginBody["role"]) => {
    const { email, password } = demoCredentials(role);
    if (!email || !password) {
        throw new AppError(
            status.SERVICE_UNAVAILABLE,
            "Demo login is not configured. Add DEMO_ADMIN_*, DEMO_PROVIDER_* and DEMO_CUSTOMER_* to the server environment.",
        );
    }

    // Demo login uses the same email + password verification as a normal sign-in.
    const result = await login({ email, password });
    if (result.status === "unverified") {
        throw new AppError(status.FORBIDDEN, "Demo account email is not verified.");
    }
    if (result.status === "two-factor") {
        throw new AppError(status.FORBIDDEN, "Demo account has two-factor authentication enabled.");
    }
    if (result.user.role !== role) {
        throw new AppError(status.FORBIDDEN, "Demo account role does not match the requested role.");
    }
    return result.user;
};

const googleDemoLogin = async () => {
    const user = await findUserByEmail(GOOGLE_DEMO_EMAIL);
    if (!user) throw new AppError(status.NOT_FOUND, "Google demo account is unavailable.");
    if (user.banned) {
        throw new AppError(status.FORBIDDEN, "This demo account has been blocked.");
    }
    return user;
};

const verifyLoginTotp = async (input: VerifyTotpBody) => {
    // Only the short-lived pending token issued by /auth/login can complete step two.
    const verified = jwtUtils.vefifyToken(input.pendingToken, envVars.ACCESS_TOKEN_SECRET);
    if (!verified.success || !verified.data) {
        throw new AppError(status.UNAUTHORIZED, "Your sign-in attempt has expired. Please log in again.");
    }
    const payload = verified.data as JwtPayload & { userId?: string; tokenType?: string };
    if (payload.tokenType !== "2fa" || !payload.userId) {
        throw new AppError(status.UNAUTHORIZED, "Your sign-in attempt has expired. Please log in again.");
    }
    const userId = payload.userId;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(status.UNAUTHORIZED, "Your sign-in attempt has expired. Please log in again.");
    if (!user.twoFactorEnabled || !user.totpSecret) {
        throw new AppError(status.BAD_REQUEST, "Authenticator is not configured for this account.");
    }
    if (user.banned) {
        throw new AppError(
            status.FORBIDDEN,
            "This account has been blocked. Contact support@availcore.com for help.",
        );
    }
    if (!verifyTotp(user.totpSecret, input.code)) {
        throw new AppError(
            status.UNAUTHORIZED,
            "That code is not valid. Open your authenticator app and try again.",
        );
    }

    return { user };
};

const forgotPassword = async (input: ForgotPasswordBody): Promise<ForgotPasswordResult> => {
    const email = input.email.trim().toLowerCase();
    const user = await findUserByEmail(email);
    // Do not reveal whether an account exists. Development fallback still returns the code when it does.
    if (!user) return { code: undefined, delivered: false };
    const code = await issueOtp(prisma, "RESET", email);
    const delivery = await sendPasswordResetCode(email, user.name, code);
    return { code: exposesDevCode(delivery) ? code : undefined, delivered: delivery.delivered };
};

const verifyResetOtp = async (input: VerifyResetOtpBody) => {
    const email = input.email.trim().toLowerCase();
    await assertOtp(prisma, "RESET", email, input.otp);
    const user = await findUserByEmail(email);
    if (!user) throw new AppError(status.NOT_FOUND, "Account not found.");
    return { valid: true };
};

const resetPassword = async (input: ResetPasswordBody) => {
    const email = input.email.trim().toLowerCase();
    const { key } = await assertOtp(prisma, "RESET", email, input.otp);
    const user = await findUserByEmail(email);
    if (!user) throw new AppError(status.NOT_FOUND, "Account not found.");

    const passwordHash = await hashPassword(input.newPassword);
    await prisma.$transaction(async (tx) => {
        const account = await tx.account.findFirst({
            where: { userId: user.id, providerId: "credential" },
        });
        if (account) {
            await tx.account.update({ where: { id: account.id }, data: { password: passwordHash } });
        } else {
            await tx.account.create({
                data: {
                    id: shortId("acc"),
                    accountId: user.id,
                    providerId: "credential",
                    userId: user.id,
                    password: passwordHash,
                },
            });
        }
        await consumeOtp(tx, key);
        // Any Better Auth sessions for this user are revoked after a password reset.
        await tx.session.deleteMany({ where: { userId: user.id } });
    });

    return { success: true };
};

const getMe = async (userId: string) => {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(status.NOT_FOUND, "Account not found.");
    if (user.banned) {
        throw new AppError(
            status.FORBIDDEN,
            "This account has been blocked. Contact support@availcore.com for help.",
        );
    }
    return toPublicUser(user);
};

export const authService = {
    register,
    getMe,
    resendVerificationOtp,
    verifyEmail,
    login,
    demoLogin,
    googleDemoLogin,
    verifyLoginTotp,
    forgotPassword,
    verifyResetOtp,
    resetPassword,
};
