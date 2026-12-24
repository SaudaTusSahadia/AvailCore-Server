import type {
    AppRole,
    BookingStatus,
    PaymentStatus,
    RefundState,
    ServiceStatus,
} from "../../../generated/prisma/enums";
import type { PublicUser, ServiceDTO } from "../../interfaces/domain.interface";

export interface AdminUserDTO extends PublicUser {
    bookingsCount: number;
    servicesCount: number;
    totalSpent: number;
}

export interface AdminServicesQuery {
    search?: string | undefined;
    status?: ServiceStatus | undefined;
    categoryId?: string | undefined;
    providerId?: string | undefined;
    page: number;
    limit: number;
}

export interface AdminServiceItem extends ServiceDTO {
    bookingsCount: number;
}

export interface AdminUsersQuery {
    search?: string | undefined;
    role?: AppRole | undefined;
    blocked?: boolean | undefined;
    page: number;
    limit: number;
}

export interface AdminBookingsQuery {
    status?: BookingStatus | undefined;
    customerId?: string | undefined;
    providerId?: string | undefined;
    serviceId?: string | undefined;
    search?: string | undefined;
    page: number;
    limit: number;
}

export interface AdminPaymentsQuery {
    status?: PaymentStatus | undefined;
    refundState?: RefundState | undefined;
    bookingId?: string | undefined;
    search?: string | undefined;
    page: number;
    limit: number;
}
