import { Request, Response } from "express";
import status from "http-status";

import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { issueSession, clearSession } from "../../utils/session";
import { toPublicUser } from "../../utils/mappers";
import type { PublicUser } from "../../interfaces/domain.interface";
import { authService } from "./auth.service";
import type {
    DemoLoginBody,
    ForgotPasswordBody,
    LoginBody,
    RegisterBody,
    ResetPasswordBody,
    VerifyEmailBody,
    VerifyResetOtpBody,
    VerifyTotpBody,
} from "./auth.type";

function sessionSubject(user: PublicUser) {
    return { id: user.id, appRole: user.role, email: user.email, name: user.name };
}

const register = catchAsync(async (req: Request, res: Response) => {
    const result = await authService.register(req.body as RegisterBody);
    sendResponse(res, {
        status: status.CREATED,
        success: true,
        message: "Account created. Enter the verification code we sent to your email.",
        data: result,
    });
});

const resendOtp = catchAsync(async (req: Request, res: Response) => {
    const result = await authService.resendVerificationOtp((req.body as { email: string }).email);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "A new verification code has been sent.",
        data: result,
    });
});

const verifyEmail = catchAsync(async (req: Request, res: Response) => {
    const result = await authService.verifyEmail(req.body as VerifyEmailBody);
    const { accessToken } = issueSession(res, sessionSubject(result.user));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Email verified. Welcome to AvailCore!",
        data: { ...result, accessToken },
    });
});

const login = catchAsync(async (req: Request, res: Response) => {
    const result = await authService.login(req.body as LoginBody);

    let accessToken: string | undefined;
    if (result.status === "ok" || result.status === "unverified") {
        ({ accessToken } = issueSession(res, sessionSubject(result.user)));
    }

    const message =
        result.status === "ok"
            ? "Signed in successfully."
            : result.status === "two-factor"
              ? "Enter the 6-digit code from your authenticator app."
              : "Verify your email to finish signing in.";

    sendResponse(res, {
        status: status.OK,
        success: true,
        message,
        data: accessToken ? { ...result, accessToken } : result,
    });
});

const demoLogin = catchAsync(async (req: Request, res: Response) => {
    const { role } = req.body as DemoLoginBody;
    const user = await authService.demoLogin(role);
    const { accessToken } = issueSession(res, sessionSubject(user));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: `Signed in to the ${role.toLowerCase()} demo account.`,
        data: { status: "ok", user, accessToken },
    });
});

const googleDemo = catchAsync(async (_req: Request, res: Response) => {
    const user = await authService.googleDemoLogin();
    const { accessToken } = issueSession(res, user);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Signed in with the Google demo account.",
        data: { status: "ok", user: toPublicUser(user), accessToken },
    });
});

const verifyTotp = catchAsync(async (req: Request, res: Response) => {
    const { user } = await authService.verifyLoginTotp(req.body as VerifyTotpBody);
    const { accessToken } = issueSession(res, user);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Two-factor verification complete.",
        data: { status: "ok", user: toPublicUser(user), accessToken },
    });
});

const forgotPassword = catchAsync(async (req: Request, res: Response) => {
    const result = await authService.forgotPassword(req.body as ForgotPasswordBody);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "If an account exists for that email, a reset code has been sent.",
        data: result,
    });
});

const verifyResetOtp = catchAsync(async (req: Request, res: Response) => {
    const result = await authService.verifyResetOtp(req.body as VerifyResetOtpBody);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Reset code verified.",
        data: result,
    });
});

const resetPassword = catchAsync(async (req: Request, res: Response) => {
    const result = await authService.resetPassword(req.body as ResetPasswordBody);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Password updated. Sign in with your new password.",
        data: result,
    });
});

const logout = catchAsync(async (_req: Request, res: Response) => {
    clearSession(res);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Signed out successfully.",
        data: { success: true },
    });
});

const me = catchAsync(async (req: Request, res: Response) => {
    const user = await authService.getMe(req.user!.userId);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Current account retrieved.",
        data: { user },
    });
});

export const authController = {
    register,
    resendOtp,
    verifyEmail,
    login,
    demoLogin,
    googleDemo,
    verifyTotp,
    forgotPassword,
    verifyResetOtp,
    resetPassword,
    logout,
    me,
};
