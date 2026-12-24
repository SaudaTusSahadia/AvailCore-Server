import type { AppRole } from "../../../generated/prisma/enums";

export interface RegisterBody {
    name: string;
    email: string;
    password: string;
}

export interface LoginBody {
    email: string;
    password: string;
}

export interface VerifyEmailBody {
    email: string;
    code: string;
}

export interface ResendOtpBody {
    email: string;
}

export interface DemoLoginBody {
    role: AppRole;
}

export interface VerifyTotpBody {
    code: string;
    pendingToken: string;
}

export interface ForgotPasswordBody {
    email: string;
}

export interface VerifyResetOtpBody {
    email: string;
    otp: string;
}

export interface ResetPasswordBody {
    email: string;
    otp: string;
    newPassword: string;
}

export interface RegisterResult {
    user: unknown;
    /** Development fallback only: returned when SMTP delivery is unavailable. */
    code: string;
    /** True when the email was accepted by the SMTP server. */
    delivered: boolean;
}

export interface ForgotPasswordResult {
    /** Development fallback only: returned when SMTP delivery is unavailable. */
    code?: string | undefined;
    /** True when the reset email was accepted by the SMTP server. */
    delivered: boolean;
}
