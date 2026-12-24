import crypto from "node:crypto";
import status from "http-status";
import type { Prisma } from "../../../generated/prisma/client";

import { prisma } from "../../lib/prisma";
import { envVars } from "../../config/env";
import { getStripe, isStripeConfigured } from "../../config/stripe.config";
import AppError from "../../errorHelpers/AppError";
import { toBooking, toBookingSummary, toPayment } from "../../utils/mappers";
import { appendTimeline } from "../../utils/timeline";
import { nextPaymentRef, shortId, stripePaymentIntentId } from "../../utils/refs";
import { buildMonthlySeries, isSameMonth, sum } from "../../utils/period";
import type { BookingDTO, PaymentDTO } from "../../interfaces/domain.interface";
import type {
    CheckoutBody,
    CheckoutTokenPayload,
    ConfirmIntentBody,
    CreateIntentBody,
    PaymentActor,
    PaymentListQuery,
} from "./payments.type";

const paymentInclude = { booking: true } satisfies Prisma.PaymentInclude;
type PaymentWithBooking = Prisma.PaymentGetPayload<{ include: typeof paymentInclude }>;

const CHECKOUT_TOKEN_TTL_MS = 10 * 60 * 1000;

/* -------------------------------------------------------------------------- */
/*                       SIMULATED STRIPE CHECKOUT TOKENS                     */
/* -------------------------------------------------------------------------- */

function sign(body: string): string {
    return crypto.createHmac("sha256", envVars.STRIPE_WEBHOOK_SECRET).update(body).digest("base64url");
}

/** Creates a signed stand-in for a Stripe checkout session + webhook event. */
function createCheckoutToken(payload: CheckoutTokenPayload): string {
    const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    return `${body}.${sign(body)}`;
}

/** Verifies the HMAC signature and expiry of a checkout token (simulated webhook signature). */
export function verifyCheckoutToken(token: string): CheckoutTokenPayload {
    const parts = token.split(".");
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
        throw new AppError(status.BAD_REQUEST, "Invalid webhook signature.");
    }
    const [body, signature] = parts as [string, string];
    const expected = sign(body);
    const receivedBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (
        receivedBuffer.length !== expectedBuffer.length ||
        !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
        throw new AppError(status.BAD_REQUEST, "Invalid webhook signature.");
    }

    let payload: CheckoutTokenPayload;
    try {
        payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as CheckoutTokenPayload;
    } catch {
        throw new AppError(status.BAD_REQUEST, "Invalid webhook signature.");
    }

    if (
        !payload ||
        typeof payload.paymentId !== "string" ||
        typeof payload.bookingId !== "string" ||
        (payload.outcome !== "SUCCEEDED" && payload.outcome !== "FAILED") ||
        typeof payload.exp !== "number"
    ) {
        throw new AppError(status.BAD_REQUEST, "Invalid webhook signature.");
    }
    if (payload.exp < Date.now()) {
        throw new AppError(status.BAD_REQUEST, "This checkout session has expired. Start the payment again.");
    }
    return payload;
}

/* -------------------------------------------------------------------------- */
/*                                  CHECKOUT                                  */
/* -------------------------------------------------------------------------- */

const checkout = async (customerId: string, input: CheckoutBody) => {
    const customer = await prisma.user.findUnique({ where: { id: customerId } });
    if (!customer) throw new AppError(status.NOT_FOUND, "Account not found.");
    if (customer.banned) throw new AppError(status.FORBIDDEN, "This account has been blocked.");

    const booking = await prisma.booking.findUnique({
        where: { id: input.bookingId },
        include: { payment: true },
    });
    if (!booking) throw new AppError(status.NOT_FOUND, "Booking not found.");
    if (booking.customerId !== customer.id) {
        throw new AppError(status.FORBIDDEN, "You can only pay for your own bookings.");
    }
    if (booking.status === "PAID" || booking.status === "COMPLETED") {
        throw new AppError(status.BAD_REQUEST, "This booking is already paid.");
    }
    if (booking.status !== "ACCEPTED") {
        throw new AppError(status.BAD_REQUEST, "Payment opens once the provider accepts your booking.");
    }

    let payment = booking.payment;
    if (!payment) {
        const now = new Date();
        payment = await prisma.$transaction(async (tx) => {
            const ref = await nextPaymentRef(tx);
            return tx.payment.create({
                data: {
                    id: `p-${shortId("pay")}`,
                    ref,
                    bookingId: booking.id,
                    customerId: customer.id,
                    providerId: booking.providerId,
                    amount: booking.amount,
                    status: "PENDING",
                    paymentMethod: "—",
                    gateway: "STRIPE",
                    refundState: "NONE",
                    createdAt: now,
                    updatedAt: now,
                },
            });
        });
    }

    const outcome = input.simulateFailure ? "FAILED" : "SUCCEEDED";
    const cardLast4 = input.cardLast4 ?? (input.simulateFailure ? "0002" : "4242");
    const payload: CheckoutTokenPayload = {
        paymentId: payment.id,
        bookingId: booking.id,
        outcome,
        cardLast4,
        exp: Date.now() + CHECKOUT_TOKEN_TTL_MS,
        nonce: crypto.randomUUID(),
    };
    const checkoutToken = createCheckoutToken(payload);

    return {
        payment: toPayment(payment),
        booking: toBooking({ ...booking, payment: null }),
        checkoutToken,
        outcome,
        amount: Number(payment.amount),
        currency: "BDT",
        expiresAt: new Date(payload.exp).toISOString(),
        webhookEndpoint: "/api/v1/payments/webhook",
    };
};

/* -------------------------------------------------------------------------- */
/*                          SIMULATED STRIPE WEBHOOK                          */
/* -------------------------------------------------------------------------- */

const webhook = async (token: string) => {
    const payload = verifyCheckoutToken(token);
    const payment = await prisma.payment.findUnique({
        where: { id: payload.paymentId },
        include: paymentInclude,
    });
    if (!payment || payment.bookingId !== payload.bookingId) {
        throw new AppError(status.NOT_FOUND, "Payment not found.");
    }
    const booking = payment.booking;

    if (payload.outcome === "SUCCEEDED") {
        // Stripe delivers webhooks at-least-once: a replayed success is a no-op.
        if (payment.status === "PAID") {
            return {
                success: true,
                outcome: "SUCCEEDED" as const,
                message: "Payment confirmed.",
                payment: toPayment(payment),
                booking: toBooking(booking),
            };
        }
        if (booking.status === "PAID" || booking.status === "COMPLETED") {
            throw new AppError(status.BAD_REQUEST, "This booking is already paid.");
        }
        if (booking.status !== "ACCEPTED") {
            throw new AppError(status.BAD_REQUEST, "Payment opens once the provider accepts your booking.");
        }

        const now = new Date();
        const nowIso = now.toISOString();
        const method = `Visa •••• ${payload.cardLast4}`;
        const updated = await prisma.$transaction(async (tx) => {
            await tx.payment.update({
                where: { id: payment.id },
                data: {
                    status: "PAID",
                    paymentMethod: method,
                    transactionId: stripePaymentIntentId(),
                    paidAt: now,
                    updatedAt: now,
                },
            });
            return tx.booking.update({
                where: { id: booking.id },
                data: {
                    status: "PAID",
                    timeline: appendTimeline(booking.timeline, {
                        status: "PAID",
                        label: "Payment confirmed by Stripe",
                        at: nowIso,
                        note: "Verified through the Stripe webhook before the booking was marked paid.",
                    }),
                },
                include: { payment: true },
            });
        });

        return {
            success: true,
            outcome: "SUCCEEDED" as const,
            message: "Payment confirmed.",
            payment: toPayment(updated.payment!),
            booking: toBooking(updated),
        };
    }

    // Declined card: the payment fails, the booking stays ACCEPTED for a retry.
    if (payment.status === "PAID") {
        throw new AppError(status.CONFLICT, "This payment has already been processed.");
    }
    const now = new Date();
    const failed = await prisma.payment.update({
        where: { id: payment.id },
        data: {
            status: "FAILED",
            paymentMethod: `Visa •••• ${payload.cardLast4}`,
            updatedAt: now,
        },
        include: paymentInclude,
    });

    return {
        success: false,
        outcome: "FAILED" as const,
        message: "Your card was declined by the issuer. No money was taken.",
        payment: toPayment(failed),
        booking: toBooking(failed.booking),
    };
};

/* -------------------------------------------------------------------------- */
/*                    STRIPE PAYMENTINTENTS (NO WEBHOOK)                     */
/* -------------------------------------------------------------------------- */

function cardMethodLabel(brand?: string, last4?: string): string {
    const label = brand ? brand.charAt(0).toUpperCase() + brand.slice(1) : "Card";
    return last4 ? `${label} **** ${last4}` : label;
}

async function createPaymentIntent(customerId: string, input: CreateIntentBody) {
    if (!isStripeConfigured()) {
        throw new AppError(
            status.SERVICE_UNAVAILABLE,
            "Stripe checkout is not configured. Add STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY to the server environment.",
        );
    }
    const stripe = getStripe();
    if (!stripe) {
        throw new AppError(status.SERVICE_UNAVAILABLE, "Stripe checkout is not configured.");
    }

    const customer = await prisma.user.findUnique({ where: { id: customerId } });
    if (!customer) throw new AppError(status.NOT_FOUND, "Account not found.");
    if (customer.banned) throw new AppError(status.FORBIDDEN, "This account has been blocked.");

    const booking = await prisma.booking.findUnique({
        where: { id: input.bookingId },
        include: { payment: true },
    });
    if (!booking) throw new AppError(status.NOT_FOUND, "Booking not found.");
    if (booking.customerId !== customer.id) {
        throw new AppError(status.FORBIDDEN, "You can only pay for your own bookings.");
    }
    if (booking.status === "PAID" || booking.status === "COMPLETED") {
        throw new AppError(status.BAD_REQUEST, "This booking is already paid.");
    }
    if (booking.status !== "ACCEPTED") {
        throw new AppError(status.BAD_REQUEST, "Payment opens once the provider accepts your booking.");
    }

    let payment = booking.payment;
    if (!payment) {
        const now = new Date();
        payment = await prisma.$transaction(async (tx) => {
            const ref = await nextPaymentRef(tx);
            return tx.payment.create({
                data: {
                    id: `p-${shortId("pay")}`,
                    ref,
                    bookingId: booking.id,
                    customerId: customer.id,
                    providerId: booking.providerId,
                    amount: booking.amount,
                    status: "PENDING",
                    paymentMethod: "-",
                    gateway: "STRIPE",
                    refundState: "NONE",
                    createdAt: now,
                    updatedAt: now,
                },
            });
        });
    }

    const currency = envVars.STRIPE_CURRENCY;
    const amountMinor = Math.round(Number(booking.amount) * 100);
    if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
        throw new AppError(status.BAD_REQUEST, "This booking has an invalid payable amount.");
    }

    let intent;
    try {
        intent = await stripe.paymentIntents.create({
            amount: amountMinor,
            currency,
            receipt_email: customer.email,
            description: `AvailCore booking ${booking.ref} - ${booking.serviceTitle}`.slice(0, 200),
            metadata: {
                bookingId: booking.id,
                paymentId: payment.id,
                customerId: customer.id,
                bookingRef: booking.ref,
            },
            automatic_payment_methods: { enabled: true },
        });
    } catch (error) {
        console.error("[stripe] PaymentIntent create failed:", error instanceof Error ? error.message : error);
        throw new AppError(
            status.BAD_GATEWAY,
            "Stripe could not start the payment. Check the Stripe keys and try again.",
        );
    }

    if (!intent.client_secret) {
        throw new AppError(status.BAD_GATEWAY, "Stripe did not return a payment client secret.");
    }

    const updatedPayment = await prisma.payment.update({
        where: { id: payment.id },
        data: {
            status: "PENDING",
            gateway: "STRIPE",
            paymentMethod: "-",
            transactionId: intent.id,
            updatedAt: new Date(),
        },
    });

    return {
        mode: "stripe" as const,
        payment: toPayment(updatedPayment),
        booking: toBooking({ ...booking, payment: null }),
        clientSecret: intent.client_secret,
        paymentIntentId: intent.id,
        publishableKey: envVars.STRIPE_PUBLISHABLE_KEY,
        amount: Number(booking.amount),
        currency: currency.toUpperCase(),
    };
}

async function confirmPaymentIntent(customerId: string, input: ConfirmIntentBody) {
    if (!isStripeConfigured()) {
        throw new AppError(
            status.SERVICE_UNAVAILABLE,
            "Stripe checkout is not configured. Add STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY to the server environment.",
        );
    }
    const stripe = getStripe();
    if (!stripe) {
        throw new AppError(status.SERVICE_UNAVAILABLE, "Stripe checkout is not configured.");
    }

    const payment = await prisma.payment.findFirst({
        where: { transactionId: input.paymentIntentId, customerId },
        include: paymentInclude,
    });
    if (!payment) throw new AppError(status.NOT_FOUND, "Payment not found for this payment intent.");
    if (input.bookingId && input.bookingId !== payment.bookingId) {
        throw new AppError(status.BAD_REQUEST, "This payment does not belong to that booking.");
    }

    const booking = payment.booking;
    const alreadyPaid = payment.status === "PAID" || booking.status === "PAID" || booking.status === "COMPLETED";
    if (alreadyPaid) {
        if (payment.status === "PAID") {
            return {
                success: true,
                outcome: "SUCCEEDED" as const,
                message: "Payment confirmed.",
                payment: toPayment(payment),
                booking: toBooking(booking),
            };
        }
        throw new AppError(status.CONFLICT, "This booking has already been paid.");
    }
    if (booking.status !== "ACCEPTED") {
        throw new AppError(status.BAD_REQUEST, "Payment opens once the provider accepts your booking.");
    }

    let intent;
    try {
        intent = await stripe.paymentIntents.retrieve(input.paymentIntentId);
    } catch (error) {
        console.error("[stripe] PaymentIntent retrieve failed:", error instanceof Error ? error.message : error);
        throw new AppError(status.BAD_REQUEST, "We could not verify this payment with Stripe. Try again.");
    }

    if (
        intent.metadata?.paymentId !== payment.id ||
        intent.metadata?.bookingId !== booking.id ||
        intent.metadata?.customerId !== customerId
    ) {
        throw new AppError(status.BAD_REQUEST, "This payment intent does not match the booking.");
    }

    const expectedMinor = Math.round(Number(payment.amount) * 100);
    if (intent.amount !== expectedMinor || intent.currency.toLowerCase() !== envVars.STRIPE_CURRENCY) {
        throw new AppError(status.BAD_REQUEST, "The Stripe payment amount does not match this booking.");
    }

    if (intent.status !== "succeeded") {
        const declined = intent.status === "requires_payment_method" || intent.status === "canceled";
        let latest = payment;
        if (declined) {
            latest = await prisma.payment.update({
                where: { id: payment.id },
                data: { status: "FAILED", gateway: "STRIPE", updatedAt: new Date() },
                include: paymentInclude,
            });
        }
        const processing = intent.status === "processing" || intent.status === "requires_action";
        return {
            success: false,
            outcome: declined ? ("FAILED" as const) : processing ? ("PENDING" as const) : ("PENDING" as const),
            message: declined
                ? "Your card was declined by the issuer. No money was taken."
                : "Payment is still processing. Refresh in a moment to check the final status.",
            payment: toPayment(latest),
            booking: toBooking(latest.booking),
        };
    }

    let method = "Card";
    if (intent.payment_method) {
        try {
            const paymentMethod =
                typeof intent.payment_method === "string"
                    ? await stripe.paymentMethods.retrieve(intent.payment_method)
                    : intent.payment_method;
            if (paymentMethod.card) {
                method = cardMethodLabel(paymentMethod.card.brand, paymentMethod.card.last4);
            }
        } catch {
            // The payment is already verified; a missing payment-method lookup only affects the label.
        }
    }

    const latestChargeId =
        typeof intent.latest_charge === "string" ? intent.latest_charge : intent.latest_charge?.id ?? intent.id;
    const now = new Date();
    const nowIso = now.toISOString();
    const updated = await prisma.$transaction(async (tx) => {
        await tx.payment.update({
            where: { id: payment.id },
            data: {
                status: "PAID",
                paymentMethod: method,
                gateway: "STRIPE",
                transactionId: latestChargeId,
                paidAt: now,
                updatedAt: now,
            },
        });
        return tx.booking.update({
            where: { id: booking.id },
            data: {
                status: "PAID",
                timeline: appendTimeline(booking.timeline, {
                    status: "PAID",
                    label: "Payment confirmed by Stripe",
                    at: nowIso,
                    note: "PaymentIntent verified server-side with Stripe before marking the booking paid.",
                }),
            },
            include: { payment: true },
        });
    });

    return {
        success: true,
        outcome: "SUCCEEDED" as const,
        message: "Payment confirmed.",
        payment: toPayment(updated.payment!),
        booking: toBooking(updated),
    };
}

/* -------------------------------------------------------------------------- */
/*                                    READ                                    */
/* -------------------------------------------------------------------------- */

function paymentScopeWhere(actor: PaymentActor): Prisma.PaymentWhereInput {
    if (actor.role === "ADMIN") return {};
    if (actor.role === "PROVIDER") return { providerId: actor.userId };
    return { customerId: actor.userId };
}

const listPayments = async (
    actor: PaymentActor,
    query: PaymentListQuery,
): Promise<{ items: PaymentDTO[]; meta: { page: number; limit: number; total: number; totalPages: number } }> => {
    const where: Prisma.PaymentWhereInput = { ...paymentScopeWhere(actor) };
    if (query.status) where.status = query.status;
    if (query.refundState) where.refundState = query.refundState;
    if (query.bookingId) where.bookingId = query.bookingId;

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

    return {
        items: payments.map(toPayment),
        meta: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / query.limit)),
        },
    };
};

const getPayment = async (actor: PaymentActor, paymentId: string): Promise<PaymentDTO> => {
    const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: paymentInclude });
    if (!payment) throw new AppError(status.NOT_FOUND, "Payment not found.");
    const canView =
        actor.role === "ADMIN" || payment.customerId === actor.userId || payment.providerId === actor.userId;
    if (!canView) throw new AppError(status.FORBIDDEN, "You do not have access to this payment.");
    return toPayment(payment);
};

/* -------------------------------------------------------------------------- */
/*                                   STATS                                    */
/* -------------------------------------------------------------------------- */

const getPaymentStats = async (actor: PaymentActor) => {
    if (actor.role === "ADMIN") {
        const payments = await prisma.payment.findMany({ include: paymentInclude });
        const paid = payments.filter((payment) => payment.status === "PAID");
        const refunded = payments.filter((payment) => payment.status === "REFUNDED");
        const refundRequests = payments
            .filter((payment) => payment.refundState === "REQUESTED")
            .sort(
                (a, b) =>
                    (b.refundRequestedAt ?? b.updatedAt).getTime() -
                    (a.refundRequestedAt ?? a.updatedAt).getTime(),
            );

        return {
            role: "ADMIN" as const,
            paidVolume: sum(paid.map((payment) => Number(payment.amount))),
            paidCount: paid.length,
            refundedTotal: sum(refunded.map((payment) => Number(payment.amount))),
            refundedCount: refunded.length,
            refundRequests: refundRequests.map((payment) => toPayment(payment)),
            pendingRefundTotal: sum(refundRequests.map((payment) => Number(payment.amount))),
            failedCount: payments.filter((payment) => payment.status === "FAILED").length,
            pendingCount: payments.filter((payment) => payment.status === "PENDING").length,
            series: buildMonthlySeries(
                paid.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
                6,
            ),
        };
    }

    if (actor.role === "PROVIDER") {
        const payments = await prisma.payment.findMany({
            where: {
                providerId: actor.userId,
                status: { in: ["PAID", "REFUNDED"] },
            },
            include: paymentInclude,
            orderBy: [{ paidAt: "desc" }, { updatedAt: "desc" }],
        });

        const rows = payments
            .map((payment) => ({ payment, booking: payment.booking }))
            .sort(
                (a, b) =>
                    (b.payment.paidAt ?? b.payment.updatedAt).getTime() -
                    (a.payment.paidAt ?? a.payment.updatedAt).getTime(),
            )
            .map((row) => ({ payment: toPayment(row.payment), booking: toBookingSummary(row.booking) }));

        const paid = payments.filter((payment) => payment.status === "PAID");
        const totalEarned = sum(paid.map((payment) => Number(payment.amount)));
        const monthRows = paid.filter((payment) => isSameMonth(payment.paidAt ?? payment.updatedAt));
        const monthEarned = sum(monthRows.map((payment) => Number(payment.amount)));
        const refundedTotal = sum(
            payments.filter((payment) => payment.status === "REFUNDED").map((payment) => Number(payment.amount)),
        );
        const pendingRefundRows = await prisma.payment.findMany({
            where: { providerId: actor.userId, refundState: "REQUESTED" },
            select: { amount: true },
        });

        const byService = new Map<string, { title: string; count: number; revenue: number }>();
        for (const payment of paid) {
            const title = payment.booking.serviceTitle || "Service booking";
            const current = byService.get(title) ?? { title, count: 0, revenue: 0 };
            current.count += 1;
            current.revenue += Number(payment.amount);
            byService.set(title, current);
        }
        const topServices = [...byService.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

        return {
            role: "PROVIDER" as const,
            rows,
            paidCount: paid.length,
            totalEarned,
            monthEarned,
            monthCount: monthRows.length,
            refundedTotal,
            average: paid.length ? Math.round(totalEarned / paid.length) : 0,
            series: buildMonthlySeries(
                paid.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
                6,
            ),
            topServices,
            topMax: topServices[0]?.revenue ?? 1,
            pendingRefundCount: pendingRefundRows.length,
            pendingRefundTotal: sum(pendingRefundRows.map((payment) => Number(payment.amount))),
        };
    }

    const payments = await prisma.payment.findMany({
        where: { customerId: actor.userId },
        include: paymentInclude,
        orderBy: [{ createdAt: "desc" }],
    });
    const paid = payments.filter((payment) => payment.status === "PAID");
    const refunded = payments.filter((payment) => payment.status === "REFUNDED");
    const requested = payments.filter((payment) => payment.refundState === "REQUESTED");

    return {
        role: "CUSTOMER" as const,
        totalPaid: sum(paid.map((payment) => Number(payment.amount))),
        paidCount: paid.length,
        monthSpent: sum(
            paid
                .filter((payment) => isSameMonth(payment.paidAt ?? payment.updatedAt))
                .map((payment) => Number(payment.amount)),
        ),
        totalRefunded: sum(refunded.map((payment) => Number(payment.amount))),
        refundedCount: refunded.length,
        pendingRefunds: requested.map((payment) => toPayment(payment)),
        pendingRefundTotal: sum(requested.map((payment) => Number(payment.amount))),
        failedCount: payments.filter((payment) => payment.status === "FAILED").length,
        series: buildMonthlySeries(
            paid.map((payment) => ({ date: payment.paidAt ?? payment.updatedAt, value: Number(payment.amount) })),
            6,
        ),
    };
};

export type { PaymentWithBooking };
export { paymentInclude };
export const paymentsService = {
    checkout,
    webhook,
    createPaymentIntent,
    confirmPaymentIntent,
    listPayments,
    getPayment,
    getPaymentStats,
};
