import type { AppRole, BookingStatus, PaymentStatus, RefundState, ServiceStatus } from "../../generated/prisma/enums";

/**
 * DTOs returned by the API. Their shapes intentionally mirror
 * `client/types/index.ts` so the frontend can consume them without translation.
 */

export interface PublicUser {
    id: string;
    name: string;
    email: string;
    role: AppRole;
    phone: string;
    address: string;
    image: string;
    isBlocked: boolean;
    twoFactorEnabled: boolean;
    emailVerified: boolean;
    createdAt: string;
    businessName?: string | undefined;
    bio?: string | undefined;
    rating?: number | undefined;
    jobsDone?: number | undefined;
    since?: number | undefined;
    readOnly?: boolean | undefined;
    isDemo?: boolean | undefined;
}

export interface CategoryDTO {
    id: string;
    name: string;
    slug: string;
    tagline: string;
    description: string;
    image: string;
    isActive: boolean;
}

export interface ProviderSummary {
    id: string;
    name: string;
    businessName?: string | undefined;
    bio?: string | undefined;
    rating?: number | undefined;
    jobsDone?: number | undefined;
    since?: number | undefined;
    image: string;
    phone: string;
}

export interface CategorySummary {
    id: string;
    name: string;
    slug: string;
    tagline: string;
}

export interface ServiceDTO {
    id: string;
    title: string;
    slug: string;
    description: string;
    price: number;
    duration: number;
    image: string;
    categoryId: string;
    providerId: string;
    areas: string[];
    status: ServiceStatus;
    highlights: string[];
    createdAt: string;
    updatedAt: string;
    category?: CategorySummary | undefined;
    provider?: ProviderSummary | undefined;
}

export interface TimelineEventDTO {
    status: BookingStatus | "CREATED";
    label: string;
    at: string;
    note?: string | undefined;
}

export interface PaymentDTO {
    id: string;
    ref: string;
    bookingId: string;
    customerId: string;
    providerId: string;
    amount: number;
    status: PaymentStatus;
    method: string;
    stripeRef: string;
    paidAt?: string | undefined;
    refundState: RefundState;
    refundRequestedAt?: string | undefined;
    refundedAt?: string | undefined;
    createdAt: string;
    updatedAt: string;
    booking?: BookingSummary | undefined;
}

export interface BookingSummary {
    id: string;
    ref: string;
    serviceTitle: string;
    serviceImage: string;
    categoryId: string;
    customerName: string;
    customerPhone: string;
    providerName: string;
    scheduledAt: string;
    duration: number;
    address: string;
    notes: string;
    amount: number;
    status: BookingStatus;
    createdAt: string;
}

export interface BookingDTO {
    id: string;
    ref: string;
    customerId: string;
    providerId: string;
    serviceId: string;
    categoryId: string;
    serviceTitle: string;
    serviceImage: string;
    providerName: string;
    customerName: string;
    customerPhone: string;
    scheduledAt: string;
    duration: number;
    address: string;
    notes: string;
    amount: number;
    status: BookingStatus;
    rejectionNote?: string | undefined;
    createdAt: string;
    updatedAt: string;
    timeline: TimelineEventDTO[];
    payment?: PaymentDTO | undefined;
}

export type LoginResultDTO =
    | { status: "ok"; user: PublicUser }
    | { status: "two-factor"; user: PublicUser; pendingToken: string; expiresAt: string; pending?: boolean }
    | { status: "unverified"; user: PublicUser; code: string; delivered: boolean };
