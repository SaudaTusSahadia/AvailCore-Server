import type {
    Booking,
    Category,
    Payment,
    Prisma,
    Service,
    User,
} from "../../generated/prisma/client";
import type {
    BookingDTO,
    BookingSummary,
    CategoryDTO,
    CategorySummary,
    PaymentDTO,
    ProviderSummary,
    PublicUser,
    ServiceDTO,
    TimelineEventDTO,
} from "../interfaces/domain.interface";

export const iso = (date: Date): string => date.toISOString();

export function toPublicUser(user: User): PublicUser {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.appRole,
        phone: user.phone,
        address: user.address,
        image: user.image ?? "",
        isBlocked: user.banned,
        twoFactorEnabled: user.twoFactorEnabled,
        emailVerified: user.emailVerified,
        createdAt: iso(user.createdAt),
        businessName: user.businessName ?? undefined,
        bio: user.bio ?? undefined,
        rating: user.rating ?? undefined,
        jobsDone: user.jobsDone > 0 ? user.jobsDone : undefined,
        since: user.since ?? undefined,
        readOnly: user.readOnly ? true : undefined,
        isDemo: user.isDemo ? true : undefined,
    };
}

export function toCategorySummary(category: Category): CategorySummary {
    return {
        id: category.id,
        name: category.name,
        slug: category.slug,
        tagline: category.tagline,
    };
}

export function toCategory(category: Category): CategoryDTO {
    return {
        id: category.id,
        name: category.name,
        slug: category.slug,
        tagline: category.tagline,
        description: category.description ?? "",
        image: category.image ?? "",
        isActive: category.isActive,
    };
}

export function toProviderSummary(user: User): ProviderSummary {
    return {
        id: user.id,
        name: user.name,
        businessName: user.businessName ?? undefined,
        bio: user.bio ?? undefined,
        rating: user.rating ?? undefined,
        jobsDone: user.jobsDone > 0 ? user.jobsDone : undefined,
        since: user.since ?? undefined,
        image: user.image ?? "",
        phone: user.phone,
    };
}

type ServiceWithRelations = Service & {
    category?: Category | null;
    provider?: User | null;
};

export function toService(service: ServiceWithRelations): ServiceDTO {
    const dto: ServiceDTO = {
        id: service.id,
        title: service.title,
        slug: service.slug,
        description: service.description,
        price: Number(service.price),
        duration: service.duration,
        image: service.image ?? "",
        categoryId: service.categoryId,
        providerId: service.providerId,
        areas: service.areas,
        status: service.status,
        highlights: service.highlights,
        createdAt: iso(service.createdAt),
        updatedAt: iso(service.updatedAt),
    };
    if (service.category) dto.category = toCategorySummary(service.category);
    if (service.provider) dto.provider = toProviderSummary(service.provider);
    return dto;
}

export function parseTimeline(value: Prisma.JsonValue): TimelineEventDTO[] {
    if (!Array.isArray(value)) return [];
    const events: TimelineEventDTO[] = [];
    for (const item of value) {
        if (!item || typeof item !== "object" || Array.isArray(item)) continue;
        const record = item as Record<string, unknown>;
        if (typeof record.status !== "string" || typeof record.label !== "string" || typeof record.at !== "string") {
            continue;
        }
        const event: TimelineEventDTO = {
            status: record.status as TimelineEventDTO["status"],
            label: record.label,
            at: record.at,
        };
        if (typeof record.note === "string" && record.note.length > 0) event.note = record.note;
        events.push(event);
    }
    return events;
}

type PaymentLike = Payment & { booking?: Booking | null };

export function toPayment(payment: PaymentLike): PaymentDTO {
    const dto: PaymentDTO = {
        id: payment.id,
        ref: payment.ref,
        bookingId: payment.bookingId,
        customerId: payment.customerId,
        providerId: payment.providerId,
        amount: Number(payment.amount),
        status: payment.status,
        method: payment.paymentMethod ?? "—",
        stripeRef: payment.transactionId ?? "",
        refundState: payment.refundState,
        createdAt: iso(payment.createdAt),
        updatedAt: iso(payment.updatedAt),
    };
    if (payment.paidAt) dto.paidAt = iso(payment.paidAt);
    if (payment.refundRequestedAt) dto.refundRequestedAt = iso(payment.refundRequestedAt);
    if (payment.refundedAt) dto.refundedAt = iso(payment.refundedAt);
    if (payment.booking) dto.booking = toBookingSummary(payment.booking);
    return dto;
}

export function toBookingSummary(booking: Booking): BookingSummary {
    return {
        id: booking.id,
        ref: booking.ref,
        serviceTitle: booking.serviceTitle,
        serviceImage: booking.serviceImage ?? "",
        categoryId: booking.categoryId,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        providerName: booking.providerName,
        scheduledAt: iso(booking.scheduledAt),
        duration: booking.duration,
        address: booking.address,
        notes: booking.notes,
        amount: Number(booking.amount),
        status: booking.status,
        createdAt: iso(booking.createdAt),
    };
}

type BookingWithPayment = Booking & { payment?: Payment | null };

export function toBooking(booking: BookingWithPayment): BookingDTO {
    const dto: BookingDTO = {
        id: booking.id,
        ref: booking.ref,
        customerId: booking.customerId,
        providerId: booking.providerId,
        serviceId: booking.serviceId ?? "",
        categoryId: booking.categoryId,
        serviceTitle: booking.serviceTitle,
        serviceImage: booking.serviceImage ?? "",
        providerName: booking.providerName,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        scheduledAt: iso(booking.scheduledAt),
        duration: booking.duration,
        address: booking.address,
        notes: booking.notes,
        amount: Number(booking.amount),
        status: booking.status,
        createdAt: iso(booking.createdAt),
        updatedAt: iso(booking.updatedAt),
        timeline: parseTimeline(booking.timeline),
    };
    if (booking.rejectionNote) dto.rejectionNote = booking.rejectionNote;
    if (booking.payment) dto.payment = toPayment(booking.payment);
    return dto;
}
