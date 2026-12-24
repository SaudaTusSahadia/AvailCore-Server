import type { PaymentStatus, RefundState } from "../../../generated/prisma/enums";
import type { AuthUser } from "../../middleware/checkAuth";

export interface CheckoutBody {
    bookingId: string;
    simulateFailure?: boolean | undefined;
    cardLast4?: string | undefined;
}

export interface WebhookBody {
    token?: string | undefined;
}

export interface CreateIntentBody {
    bookingId: string;
}

export interface ConfirmIntentBody {
    paymentIntentId: string;
    bookingId?: string | undefined;
}

export type PaymentActor = Pick<AuthUser, "userId" | "role">;

export interface PaymentListQuery {
    status?: PaymentStatus | undefined;
    refundState?: RefundState | undefined;
    bookingId?: string | undefined;
    page: number;
    limit: number;
}

export interface CheckoutTokenPayload {
    paymentId: string;
    bookingId: string;
    outcome: "SUCCEEDED" | "FAILED";
    cardLast4: string;
    exp: number;
    nonce: string;
}
