import status from "http-status";
import type { Prisma } from "../../../generated/prisma/client";
import type { AppRole, BookingStatus, RefundState, ServiceStatus } from "../../../generated/prisma/enums";

import { prisma } from "../../lib/prisma";
import AppError from "../../errorHelpers/AppError";
import { toBooking, toPayment, toPublicUser, toService } from "../../utils/mappers";
import { appendTimeline } from "../../utils/timeline";
import { buildMonthlySeries, isSameMonth } from "../../utils/period";
import type { BookingDTO, PaymentDTO } from "../../interfaces/domain.interface";
import type { AdminServiceItem, AdminUserDTO } from "./admin.type";

const BOOKING_STATUS_ORDER: BookingStatus[] = [
    "PENDING",
    "ACCEPTED",
    "PAID",
    "COMPLETED",
    "REJECTED",
    "CANCELLED",
];

const serviceInclude = {
    category: true,
    provider: true,
    _count: { select: { bookings: true } },
} satisfies Prisma.ServiceInclude;

const paymentInclude = { booking: true } satisfies Prisma.PaymentInclude;
const bookingInclude = { payment: true } satisfies Prisma.BookingInclude;

type Meta = { page: number; limit: number; total: number; totalPages: number };
const metaOf = (page: number, limit: number, total: number): Meta => ({
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
});

/* -------------------------------------------------------------------------- */
/*                                  OVERVIEW                                  */
/* -------------------------------------------------------------------------- */

const getOverview = async () => {
    const [users, services, bookings, payments] = await Promise.all([
        prisma.user.findMany({
            select: { appRole: true, banned: true, createdAt: true },
        }),
        prisma.service.findMany({ select: { status: true, createdAt: true } }),
        prisma.booking.findMany({ include: bookingInclude, orderBy: { createdAt: "desc" } }),
        prisma.payment.findMany({ include: paymentInclude, orderBy: { createdAt: "desc" } }),
    ]);

    const customers = users.filter((user) => user.appRole === "CUSTOMER").length;
    const providers = users.filter((user) => user.appRole === "PROVIDER").length;
    const admins = users.filter((user) => user.appRole === "ADMIN").length;
    const blocked = users.filter((user) => user.banned).length;

    const activeServices = services.filter((service) => service.status === "ACTIVE").length;
    const monthBookings = bookings.filter((booking) => isSameMonth(booking.createdAt)).length;

    const paidPayments = payments.filter((payment) => payment.status === "PAID");
    const paidVolume = paidPayments.reduce((total, payment) => total + Number(payment.amount), 0);
    const refunded = payments.filter((payment) => payment.status === "REFUNDED");
    const refundedTotal = refunded.reduce((total, payment) => total + Number(payment.amount), 0);
    const refundRequests = payments
        .filter((payment) => payment.refundState === "REQUESTED")
        .sort(
            (a, b) =>
                (b.refundRequestedAt ?? b.updatedAt).getTime() -
                (a.refundRequestedAt ?? a.updatedAt).getTime(),
        );

    const statusCounts = BOOKING_STATUS_ORDER.map((bookingStatus) => ({
        status: bookingStatus,
        count: bookings.filter((booking) => booking.status === bookingStatus).length,
    }));
    const maxStatus = Math.max(1, ...statusCounts.map((item) => item.count));

    return {
        totals: { users: users.length, customers, providers, admins, blocked },
        services: { total: services.length, active: activeServices },
        bookingsTotal: bookings.length,
        monthBookings,
        paidVolume,
        paidCount: paidPayments.length,
        refundedTotal,
        refundedCount: refunded.length,
        refundRequests: refundRequests.map(toPayment),
        statusCounts,
        maxStatus,
        series: buildMonthlySeries(
            bookings.map((booking) => ({ date: booking.createdAt, value: 1 })),
            6,
        ),
        revenueSeries: buildMonthlySeries(
            paidPayments.map((payment) => ({
                date: payment.paidAt ?? payment.updatedAt,
                value: Number(payment.amount),
            })),
            6,
        ),
        recentBookings: bookings.slice(0, 6).map(toBooking),
        recentPayments: payments.slice(0, 6).map(toPayment),
    };
};

/* -------------------------------------------------------------------------- */
/*                                    USERS                                   */
/* -------------------------------------------------------------------------- */

const listUsers = async (query: {
    search?: string | undefined;
    role?: AppRole | undefined;
    blocked?: boolean | undefined;
    page: number;
    limit: number;
}): Promise<{ items: AdminUserDTO[]; meta: Meta }> => {
    const where: Prisma.UserWhereInput = {};
    if (query.role) where.appRole = query.role;
    if (query.blocked !== undefined) where.banned = query.blocked;
    if (query.search) {
        const search = query.search;
        where.OR = [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { phone: { contains: search, mode: "insensitive" } },
            { businessName: { contains: search, mode: "insensitive" } },
        ];
    }

    const skip = (query.page - 1) * query.limit;
    const [total, users] = await prisma.$transaction([
        prisma.user.count({ where }),
        prisma.user.findMany({
            where,
            orderBy: [{ createdAt: "desc" }],
            skip,
            take: query.limit,
            include: {
                _count: { select: { customerBookings: true, providerBookings: true, services: true } },
            },
        }),
    ]);

    const ids = users.map((user) => user.id);
    const spentGroups = ids.length
        ? await prisma.payment.groupBy({
              by: ["customerId"],
              where: { customerId: { in: ids }, status: "PAID" },
              _sum: { amount: true },
          })
        : [];
    const spentByUser = new Map(spentGroups.map((group) => [group.customerId, Number(group._sum.amount ?? 0)]));

    const items: AdminUserDTO[] = users.map((user) => ({
        ...toPublicUser(user),
        bookingsCount: user._count.customerBookings + user._count.providerBookings,
        servicesCount: user._count.services,
        totalSpent: spentByUser.get(user.id) ?? 0,
    }));

    return { items, meta: metaOf(query.page, query.limit, total) };
};

const updateUserRole = async (actorId: string, userId: string, role: AppRole): Promise<AdminUserDTO> => {
    if (actorId === userId) {
        throw new AppError(status.BAD_REQUEST, "You cannot change your own role.");
    }
    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) throw new AppError(status.NOT_FOUND, "User not found.");

    const updated = await prisma.user.update({
        where: { id: userId },
        data: { appRole: role, role: role === "ADMIN" ? "admin" : "user" },
    });

    const [bookingsCount, servicesCount, spent] = await Promise.all([
        prisma.booking.count({ where: { OR: [{ customerId: userId }, { providerId: userId }] } }),
        prisma.service.count({ where: { providerId: userId } }),
        prisma.payment.aggregate({ where: { customerId: userId, status: "PAID" }, _sum: { amount: true } }),
    ]);

    return {
        ...toPublicUser(updated),
        bookingsCount,
        servicesCount,
        totalSpent: Number(spent._sum.amount ?? 0),
    };
};

const setUserBlocked = async (actorId: string, userId: string, blocked: boolean): Promise<AdminUserDTO> => {
    if (actorId === userId) {
        throw new AppError(status.BAD_REQUEST, "You cannot block your own account.");
    }
    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) throw new AppError(status.NOT_FOUND, "User not found.");

    const updated = await prisma.$transaction(async (tx) => {
        const next = await tx.user.update({
            where: { id: userId },
            data: {
                banned: blocked,
                banReason: blocked ? "Blocked by AvailCore admin" : null,
                banExpires: null,
            },
        });
        if (blocked) {
            // Revoke any Better Auth sessions; AvailCore JWT sessions are rejected by checkAuth
            // because the account is re-read (and found banned) on the very next request.
            await tx.session.deleteMany({ where: { userId } });
        }
        return next;
    });

    const [bookingsCount, servicesCount, spent] = await Promise.all([
        prisma.booking.count({ where: { OR: [{ customerId: userId }, { providerId: userId }] } }),
        prisma.service.count({ where: { providerId: userId } }),
        prisma.payment.aggregate({ where: { customerId: userId, status: "PAID" }, _sum: { amount: true } }),
    ]);

    return {
        ...toPublicUser(updated),
        bookingsCount,
        servicesCount,
        totalSpent: Number(spent._sum.amount ?? 0),
    };
};

/* -------------------------------------------------------------------------- */
/*                                  SERVICES                                  */
/* -------------------------------------------------------------------------- */

const listServices = async (query: {
    search?: string | undefined;
    status?: ServiceStatus | undefined;
    categoryId?: string | undefined;
    providerId?: string | undefined;
    page: number;
    limit: number;
}): Promise<{ items: AdminServiceItem[]; meta: Meta }> => {
    const where: Prisma.ServiceWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.providerId) where.providerId = query.providerId;
    if (query.search) {
        const search = query.search;
        where.OR = [
            { title: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { provider: { name: { contains: search, mode: "insensitive" } } },
            { provider: { businessName: { contains: search, mode: "insensitive" } } },
        ];
    }

    const skip = (query.page - 1) * query.limit;
    const [total, services] = await prisma.$transaction([
        prisma.service.count({ where }),
        prisma.service.findMany({
            where,
            include: serviceInclude,
            orderBy: [{ createdAt: "desc" }],
            skip,
            take: query.limit,
        }),
    ]);

    const items: AdminServiceItem[] = services.map((service) => ({
        ...toService(service),
        bookingsCount: service._count.bookings,
    }));

    return { items, meta: metaOf(query.page, query.limit, total) };
};

const setServiceStatus = async (serviceId: string, nextStatus: ServiceStatus): Promise<AdminServiceItem> => {
    const existing = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!existing) throw new AppError(status.NOT_FOUND, "Service not found.");

    const service = await prisma.service.update({
        where: { id: serviceId },
        data: { status: nextStatus },
        include: serviceInclude,
    });

    return { ...toService(service), bookingsCount: service._count.bookings };
};

/* -------------------------------------------------------------------------- */
/*                                  BOOKINGS                                  */
/* -------------------------------------------------------------------------- */

const listBookings = async (query: {
    status?: BookingStatus | undefined;
    customerId?: string | undefined;
    providerId?: string | undefined;
    serviceId?: string | undefined;
    search?: string | undefined;
    page: number;
    limit: number;
}): Promise<{ items: BookingDTO[]; meta: Meta }> => {
    const where: Prisma.BookingWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.customerId) where.customerId = query.customerId;
    if (query.providerId) where.providerId = query.providerId;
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
            orderBy: [{ createdAt: "desc" }],
            skip,
            take: query.limit,
        }),
    ]);

    return { items: bookings.map(toBooking), meta: metaOf(query.page, query.limit, total) };
};

/* -------------------------------------------------------------------------- */
/*                                  PAYMENTS                                  */
/* -------------------------------------------------------------------------- */

const listPayments = async (query: {
    status?: "PENDING" | "PAID" | "FAILED" | "REFUNDED" | undefined;
    refundState?: RefundState | undefined;
    bookingId?: string | undefined;
    search?: string | undefined;
    page: number;
    limit: number;
}): Promise<{ items: PaymentDTO[]; meta: Meta }> => {
    const where: Prisma.PaymentWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.refundState) where.refundState = query.refundState;
    if (query.bookingId) where.bookingId = query.bookingId;
    if (query.search) {
        const search = query.search;
        where.OR = [
            { ref: { contains: search, mode: "insensitive" } },
            { transactionId: { contains: search, mode: "insensitive" } },
            { booking: { ref: { contains: search, mode: "insensitive" } } },
            { booking: { serviceTitle: { contains: search, mode: "insensitive" } } },
            { booking: { customerName: { contains: search, mode: "insensitive" } } },
            { booking: { providerName: { contains: search, mode: "insensitive" } } },
        ];
    }

    const skip = (query.page - 1) * query.limit;
    const [total, payments] = await prisma.$transaction([
        prisma.payment.count({ where }),
        prisma.payment.findMany({
            where,
            include: paymentInclude,
            orderBy: [{ createdAt: "desc" }],
            skip,
            take: query.limit,
        }),
    ]);

    return { items: payments.map(toPayment), meta: metaOf(query.page, query.limit, total) };
};

const markRefundDone = async (paymentId: string): Promise<PaymentDTO> => {
    const payment = await prisma.payment.findUnique({
        where: { id: paymentId },
        include: paymentInclude,
    });
    if (!payment) throw new AppError(status.NOT_FOUND, "Payment not found.");
    if (payment.refundState !== "REQUESTED") {
        throw new AppError(status.BAD_REQUEST, "This payment has no pending refund request.");
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const amountLabel = Number(payment.amount).toLocaleString("en-US");

    const updated = await prisma.$transaction(async (tx) => {
        await tx.payment.update({
            where: { id: payment.id },
            data: {
                refundState: "REFUNDED",
                status: "REFUNDED",
                refundedAt: now,
                updatedAt: now,
            },
        });
        if (payment.booking) {
            await tx.booking.update({
                where: { id: payment.booking.id },
                data: {
                    timeline: appendTimeline(payment.booking.timeline, {
                        status: "CANCELLED",
                        label: "Refund processed",
                        at: nowIso,
                        note: `Manual refund of ৳${amountLabel} completed by AvailCore.`,
                    }),
                },
            });
        }
        return tx.payment.findUniqueOrThrow({ where: { id: payment.id }, include: paymentInclude });
    });

    return toPayment(updated);
};

export const adminService = {
    getOverview,
    listUsers,
    updateUserRole,
    setUserBlocked,
    listServices,
    setServiceStatus,
    listBookings,
    listPayments,
    markRefundDone,
};
