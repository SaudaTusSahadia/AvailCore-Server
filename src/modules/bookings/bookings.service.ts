import status from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import type { BookingStatus } from "../../../generated/prisma/enums";

import { prisma } from "../../lib/prisma";
import AppError from "../../errorHelpers/AppError";
import { toBooking } from "../../utils/mappers";
import { appendTimeline, initialTimeline } from "../../utils/timeline";
import { nextBookingRef, nextPaymentRef, shortId } from "../../utils/refs";
import { buildMonthlySeries, isSameMonth, sum } from "../../utils/period";
import type { BookingDTO } from "../../interfaces/domain.interface";
import type {
    BookingActor,
    BookingListQuery,
    BookingSort,
    CancelBookingResult,
    CreateBookingBody,
} from "./bookings.type";

const bookingInclude = { payment: true } satisfies Prisma.BookingInclude;
type BookingWithPayment = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;

/** Bookings that occupy a provider's calendar. */
const BUSY_STATUSES: BookingStatus[] = ["ACCEPTED", "PAID"];
const OPEN_BOOKING_STATUSES: BookingStatus[] = ["PENDING", "ACCEPTED", "PAID"];

const BOOKING_STATUSES: BookingStatus[] = [
    "PENDING",
    "ACCEPTED",
    "PAID",
    "COMPLETED",
    "REJECTED",
    "CANCELLED",
];

function orderByFor(sort: BookingSort): Prisma.BookingOrderByWithRelationInput[] {
    switch (sort) {
        case "oldest":
            return [{ createdAt: "asc" }];
        case "scheduled-asc":
            return [{ scheduledAt: "asc" }];
        case "scheduled-desc":
            return [{ scheduledAt: "desc" }];
        case "newest":
        default:
            return [{ createdAt: "desc" }];
    }
}

const endOf = (start: Date, durationMinutes: number): number =>
    start.getTime() + durationMinutes * 60 * 1000;

async function findBookingRecord(idOrRef: string): Promise<BookingWithPayment> {
    const booking = await prisma.booking.findFirst({
        where: { OR: [{ id: idOrRef }, { ref: idOrRef }] },
        include: bookingInclude,
    });
    if (!booking) throw new AppError(status.NOT_FOUND, "Booking not found.");
    return booking;
}

async function findProviderOverlap(
    providerId: string,
    scheduledAt: Date,
    duration: number,
    excludeBookingId: string,
) {
    const busy = await prisma.booking.findMany({
        where: {
            providerId,
            id: { not: excludeBookingId },
            status: { in: BUSY_STATUSES },
        },
        select: { id: true, ref: true, serviceTitle: true, scheduledAt: true, duration: true },
    });
    const start = scheduledAt.getTime();
    const end = endOf(scheduledAt, duration);
    return busy.find((other) => {
        const otherStart = other.scheduledAt.getTime();
        const otherEnd = endOf(other.scheduledAt, other.duration);
        return start < otherEnd && otherStart < end;
    });
}

/* -------------------------------------------------------------------------- */
/*                                   CREATE                                   */
/* -------------------------------------------------------------------------- */

const createBooking = async (customerId: string, input: CreateBookingBody): Promise<BookingDTO> => {
    const customer = await prisma.user.findUnique({ where: { id: customerId } });
    if (!customer) throw new AppError(status.NOT_FOUND, "Account not found.");
    if (customer.banned) throw new AppError(status.FORBIDDEN, "This account has been blocked.");
    if (customer.appRole !== "CUSTOMER") {
        throw new AppError(status.FORBIDDEN, "Only customer accounts can book a service.");
    }
    if (!customer.phone.trim()) {
        throw new AppError(status.BAD_REQUEST, "Add a phone number to your profile before booking.");
    }
    const address = input.address.trim();
    if (!address) {
        throw new AppError(status.BAD_REQUEST, "Add the service address before booking.");
    }

    const service = await prisma.service.findUnique({
        where: { id: input.serviceId },
        include: { provider: true },
    });
    if (!service) throw new AppError(status.NOT_FOUND, "This service no longer exists.");
    if (service.status !== "ACTIVE") {
        throw new AppError(status.BAD_REQUEST, "This service is currently unavailable.");
    }
    if (service.provider.banned) {
        throw new AppError(status.BAD_REQUEST, "This provider is currently unavailable.");
    }

    const when = new Date(input.scheduledAt);
    if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
        throw new AppError(status.BAD_REQUEST, "Choose a date and time in the future.");
    }

    const booking = await prisma.$transaction(async (tx) => {
        const now = new Date();
        const bookingId = shortId("b");
        const ref = await nextBookingRef(tx);
        const paymentRef = await nextPaymentRef(tx);

        await tx.booking.create({
            data: {
                id: bookingId,
                ref,
                customerId: customer.id,
                providerId: service.providerId,
                serviceId: service.id,
                categoryId: service.categoryId,
                serviceTitle: service.title,
                serviceImage: service.image,
                providerName: service.provider.businessName ?? service.provider.name,
                customerName: customer.name,
                customerPhone: customer.phone,
                scheduledAt: when,
                duration: service.duration,
                address,
                notes: input.notes?.trim() ?? "",
                amount: service.price,
                status: "PENDING",
                timeline: initialTimeline(now.toISOString()),
                createdAt: now,
                updatedAt: now,
            },
        });

        await tx.payment.create({
            data: {
                id: `p-${bookingId}`,
                ref: paymentRef,
                bookingId,
                customerId: customer.id,
                providerId: service.providerId,
                amount: service.price,
                status: "PENDING",
                paymentMethod: "—",
                gateway: "STRIPE",
                refundState: "NONE",
                createdAt: now,
                updatedAt: now,
            },
        });

        return tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: bookingInclude });
    });

    return toBooking(booking);
};

/* -------------------------------------------------------------------------- */
/*                                    READ                                    */
/* -------------------------------------------------------------------------- */

function scopeWhere(actor: BookingActor): Prisma.BookingWhereInput {
    if (actor.role === "ADMIN") return {};
    if (actor.role === "PROVIDER") return { providerId: actor.userId };
    return { customerId: actor.userId };
}

const listBookings = async (
    actor: BookingActor,
    query: BookingListQuery,
): Promise<{ items: BookingDTO[]; meta: { page: number; limit: number; total: number; totalPages: number } }> => {
    const where: Prisma.BookingWhereInput = { ...scopeWhere(actor) };
    if (query.status) where.status = query.status;
    if (query.serviceId) where.serviceId = query.serviceId;
    if (query.search) {
        const search = query.search;
        where.OR = [
            { ref: { contains: search, mode: "insensitive" } },
            { serviceTitle: { contains: search, mode: "insensitive" } },
            { customerName: { contains: search, mode: "insensitive" } },
            { providerName: { contains: search, mode: "insensitive" } },
            { address: { contains: search, mode: "insensitive" } },
        ];
    }

    const skip = (query.page - 1) * query.limit;
    const [total, bookings] = await prisma.$transaction([
        prisma.booking.count({ where }),
        prisma.booking.findMany({
            where,
            include: bookingInclude,
            orderBy: orderByFor(query.sort),
            skip,
            take: query.limit,
        }),
    ]);

    return {
        items: bookings.map(toBooking),
        meta: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / query.limit)),
        },
    };
};

const getBooking = async (actor: BookingActor, idOrRef: string): Promise<BookingDTO> => {
    const booking = await findBookingRecord(idOrRef);
    const canView =
        actor.role === "ADMIN" || booking.customerId === actor.userId || booking.providerId === actor.userId;
    if (!canView) throw new AppError(status.FORBIDDEN, "You do not have access to this booking.");
    return toBooking(booking);
};

/* -------------------------------------------------------------------------- */
/*                              PROVIDER ACTIONS                              */
/* -------------------------------------------------------------------------- */

async function requireOwnedProviderBooking(providerId: string, idOrRef: string): Promise<BookingWithPayment> {
    const provider = await prisma.user.findUnique({ where: { id: providerId } });
    if (!provider) throw new AppError(status.NOT_FOUND, "Account not found.");
    if (provider.appRole !== "PROVIDER") {
        throw new AppError(status.FORBIDDEN, "Provider access is required.");
    }
    const booking = await findBookingRecord(idOrRef);
    if (booking.providerId !== provider.id) {
        throw new AppError(status.FORBIDDEN, "You can only manage your own bookings.");
    }
    return booking;
}

const acceptBooking = async (providerId: string, idOrRef: string): Promise<BookingDTO> => {
    const booking = await requireOwnedProviderBooking(providerId, idOrRef);
    if (booking.status !== "PENDING") {
        throw new AppError(status.BAD_REQUEST, "Only pending requests can be accepted.");
    }

    const provider = await prisma.user.findUniqueOrThrow({ where: { id: providerId } });
    const overlap = await findProviderOverlap(providerId, booking.scheduledAt, booking.duration, booking.id);
    if (overlap) {
        throw new AppError(
            status.CONFLICT,
            `This job overlaps with ${overlap.ref} (${overlap.serviceTitle}). You cannot take overlapping bookings.`,
        );
    }

    const nowIso = new Date().toISOString();
    const updated = await prisma.booking.update({
        where: { id: booking.id },
        data: {
            status: "ACCEPTED",
            timeline: appendTimeline(booking.timeline, {
                status: "ACCEPTED",
                label: `Accepted by ${provider.businessName ?? provider.name}`,
                at: nowIso,
            }),
        },
        include: bookingInclude,
    });
    return toBooking(updated);
};

const rejectBooking = async (providerId: string, idOrRef: string, noteInput: string): Promise<BookingDTO> => {
    const booking = await requireOwnedProviderBooking(providerId, idOrRef);
    if (booking.status !== "PENDING") {
        throw new AppError(status.BAD_REQUEST, "Only pending requests can be declined.");
    }
    const note = noteInput.trim();
    if (!note) {
        throw new AppError(status.BAD_REQUEST, "Add a short note so the customer knows why.");
    }

    const nowIso = new Date().toISOString();
    const updated = await prisma.$transaction(async (tx) => {
        if (booking.payment && booking.payment.status === "PENDING") {
            await tx.payment.update({
                where: { id: booking.payment.id },
                data: { status: "FAILED", updatedAt: new Date(nowIso) },
            });
        }
        return tx.booking.update({
            where: { id: booking.id },
            data: {
                status: "REJECTED",
                rejectionNote: note,
                timeline: appendTimeline(booking.timeline, {
                    status: "REJECTED",
                    label: "Request declined by provider",
                    at: nowIso,
                    note,
                }),
            },
            include: bookingInclude,
        });
    });
    return toBooking(updated);
};

const completeBooking = async (providerId: string, idOrRef: string): Promise<BookingDTO> => {
    const booking = await requireOwnedProviderBooking(providerId, idOrRef);
    if (booking.status !== "PAID") {
        throw new AppError(status.BAD_REQUEST, "Unpaid bookings cannot be completed.");
    }

    const nowIso = new Date().toISOString();
    const updated = await prisma.booking.update({
        where: { id: booking.id },
        data: {
            status: "COMPLETED",
            timeline: appendTimeline(booking.timeline, {
                status: "COMPLETED",
                label: "Service completed",
                at: nowIso,
                note: "Marked complete by the provider.",
            }),
        },
        include: bookingInclude,
    });
    return toBooking(updated);
};

/* -------------------------------------------------------------------------- */
/*                              CUSTOMER ACTIONS                              */
/* -------------------------------------------------------------------------- */

const cancelBooking = async (customerId: string, idOrRef: string): Promise<CancelBookingResult> => {
    const customer = await prisma.user.findUnique({ where: { id: customerId } });
    if (!customer) throw new AppError(status.NOT_FOUND, "Account not found.");
    if (customer.banned) throw new AppError(status.FORBIDDEN, "This account has been blocked.");

    const booking = await findBookingRecord(idOrRef);
    if (booking.customerId !== customer.id) {
        throw new AppError(status.FORBIDDEN, "You can only cancel your own bookings.");
    }
    if (!OPEN_BOOKING_STATUSES.includes(booking.status)) {
        throw new AppError(status.BAD_REQUEST, "This booking can no longer be cancelled.");
    }

    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const payment = booking.payment;
    const wasPaid = booking.status === "PAID" && payment?.status === "PAID";
    const hoursToStart = (booking.scheduledAt.getTime() - now) / 3_600_000;
    const refundEligible = wasPaid && hoursToStart >= 24;

    let note = "No payment was captured.";
    if (wasPaid && refundEligible && payment) {
        note = "Full refund requested. Our team processes refunds within 5–7 working days.";
    } else if (wasPaid) {
        note = "Cancelled within 24 hours of the service — not eligible for a refund under the policy.";
    }

    const updated = await prisma.$transaction(async (tx) => {
        if (payment) {
            if (wasPaid && refundEligible) {
                await tx.payment.update({
                    where: { id: payment.id },
                    data: { refundState: "REQUESTED", refundRequestedAt: new Date(nowIso), updatedAt: new Date(nowIso) },
                });
            } else if (payment.status === "PENDING") {
                await tx.payment.update({
                    where: { id: payment.id },
                    data: { status: "FAILED", updatedAt: new Date(nowIso) },
                });
            }
        }
        return tx.booking.update({
            where: { id: booking.id },
            data: {
                status: "CANCELLED",
                timeline: appendTimeline(booking.timeline, {
                    status: "CANCELLED",
                    label: "Booking cancelled by customer",
                    at: nowIso,
                    note,
                }),
            },
            include: bookingInclude,
        });
    });

    return { booking: toBooking(updated), refundEligible, note };
};

/* -------------------------------------------------------------------------- */
/*                                   STATS                                    */
/* -------------------------------------------------------------------------- */

function countByStatus(bookings: Array<{ status: BookingStatus }>): Record<BookingStatus, number> {
    const counts = Object.fromEntries(BOOKING_STATUSES.map((item) => [item, 0])) as Record<BookingStatus, number>;
    for (const booking of bookings) counts[booking.status] += 1;
    return counts;
}

const getBookingStats = async (actor: BookingActor) => {
    const now = Date.now();

    if (actor.role === "ADMIN") {
        const [bookings, users, services] = await Promise.all([
            prisma.booking.findMany({ include: bookingInclude, orderBy: { createdAt: "desc" } }),
            prisma.user.findMany({ select: { appRole: true, banned: true } }),
            prisma.service.findMany({ select: { status: true } }),
        ]);
        const recentBookings = bookings.slice(0, 6).map(toBooking);
        return {
            role: "ADMIN" as const,
            totalBookings: bookings.length,
            byStatus: countByStatus(bookings),
            bookingsThisMonth: bookings.filter((booking) => isSameMonth(booking.createdAt)).length,
            series: buildMonthlySeries(bookings.map((booking) => ({ date: booking.createdAt, value: 1 })), 6),
            recentBookings,
            users: {
                total: users.length,
                customers: users.filter((user) => user.appRole === "CUSTOMER").length,
                providers: users.filter((user) => user.appRole === "PROVIDER").length,
                admins: users.filter((user) => user.appRole === "ADMIN").length,
                blocked: users.filter((user) => user.banned).length,
            },
            services: {
                total: services.length,
                active: services.filter((service) => service.status === "ACTIVE").length,
            },
        };
    }

    if (actor.role === "PROVIDER") {
        const [bookings, payments, services] = await Promise.all([
            prisma.booking.findMany({
                where: { providerId: actor.userId },
                include: bookingInclude,
                orderBy: { scheduledAt: "asc" },
            }),
            prisma.payment.findMany({ where: { providerId: actor.userId } }),
            prisma.service.findMany({ where: { providerId: actor.userId }, select: { status: true } }),
        ]);

        const pending = bookings.filter((booking) => booking.status === "PENDING");
        const upcoming = bookings.filter(
            (booking) =>
                (booking.status === "ACCEPTED" || booking.status === "PAID") &&
                endOf(booking.scheduledAt, booking.duration) > now,
        );
        const awaitingPayment = bookings.filter((booking) => booking.status === "ACCEPTED");
        const completed = bookings.filter((booking) => booking.status === "COMPLETED");
        const recentCompleted = [...completed]
            .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
            .slice(0, 4);

        const earned = payments.filter((payment) => payment.status === "PAID");
        const totalEarned = sum(earned.map((payment) => Number(payment.amount)));
        const monthEarned = sum(
            earned
                .filter((payment) => isSameMonth(payment.paidAt ?? payment.updatedAt))
                .map((payment) => Number(payment.amount)),
        );
        const securedUpcoming = sum(
            payments
                .filter((payment) => payment.status === "PAID" && payment.refundState === "NONE")
                .map((payment) => Number(payment.amount)),
        );

        return {
            role: "PROVIDER" as const,
            totalBookings: bookings.length,
            byStatus: countByStatus(bookings),
            totalServices: services.length,
            activeServices: services.filter((service) => service.status === "ACTIVE").length,
            pending: pending.map(toBooking),
            pendingTotal: sum(pending.map((booking) => Number(booking.amount))),
            upcoming: upcoming.map(toBooking),
            awaitingPayment: awaitingPayment.map(toBooking),
            completedCount: completed.length,
            recentCompleted: recentCompleted.map(toBooking),
            totalEarned,
            monthEarned,
            securedUpcoming,
            series: buildMonthlySeries(
                earned.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
                6,
            ),
        };
    }

    const [bookings, payments] = await Promise.all([
        prisma.booking.findMany({
            where: { customerId: actor.userId },
            include: bookingInclude,
            orderBy: { createdAt: "desc" },
        }),
        prisma.payment.findMany({ where: { customerId: actor.userId } }),
    ]);

    const active = bookings.filter(
        (booking) =>
            OPEN_BOOKING_STATUSES.includes(booking.status) &&
            booking.scheduledAt.getTime() >= now - 3 * 3_600_000,
    );
    const upcoming = [...active].sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
    const nextVisit =
        upcoming.find((booking) => booking.status === "PAID") ??
        upcoming.find((booking) => booking.status === "ACCEPTED") ??
        upcoming[0] ??
        null;
    const awaiting = active.filter((booking) => booking.status === "ACCEPTED");
    const completed = bookings.filter((booking) => booking.status === "COMPLETED");
    const paidPayments = payments.filter((payment) => payment.status === "PAID");

    return {
        role: "CUSTOMER" as const,
        totalBookings: bookings.length,
        byStatus: countByStatus(bookings),
        upcoming: upcoming.map(toBooking),
        nextVisit: nextVisit ? toBooking(nextVisit) : null,
        awaitingPayment: awaiting.map(toBooking),
        awaitingTotal: sum(awaiting.map((booking) => Number(booking.amount))),
        completedCount: completed.length,
        totalPaid: sum(paidPayments.map((payment) => Number(payment.amount))),
        paidCount: paidPayments.length,
        recentBookings: bookings.slice(0, 5).map(toBooking),
        series: buildMonthlySeries(
            paidPayments.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
            6,
        ),
    };
};

export type { BookingWithPayment };
export { bookingInclude, findBookingRecord };
export const bookingsService = {
    createBooking,
    listBookings,
    getBooking,
    acceptBooking,
    rejectBooking,
    completeBooking,
    cancelBooking,
    getBookingStats,
};
