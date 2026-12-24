import type { BookingStatus } from "../../../generated/prisma/enums";
import type { AuthUser } from "../../middleware/checkAuth";

export interface CreateBookingBody {
    serviceId: string;
    scheduledAt: string;
    address: string;
    notes?: string | undefined;
}

export type BookingSort = "newest" | "oldest" | "scheduled-asc" | "scheduled-desc";

export interface BookingListQuery {
    status?: BookingStatus | undefined;
    serviceId?: string | undefined;
    search?: string | undefined;
    sort: BookingSort;
    page: number;
    limit: number;
}

export interface RejectBookingBody {
    note: string;
}

export interface CancelBookingResult {
    booking: unknown;
    refundEligible: boolean;
    note: string;
}

export type BookingActor = Pick<AuthUser, "userId" | "role">;
