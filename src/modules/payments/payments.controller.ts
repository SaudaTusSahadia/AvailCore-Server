import { Request, Response } from "express";
import status from "http-status";

import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { paymentsService } from "./payments.service";
import type {
    CheckoutBody,
    ConfirmIntentBody,
    CreateIntentBody,
    PaymentActor,
    PaymentListQuery,
    WebhookBody,
} from "./payments.type";

const actorOf = (req: Request): PaymentActor => ({
    userId: req.user!.userId,
    role: req.user!.role,
});

const checkout = catchAsync(async (req: Request, res: Response) => {
    const result = await paymentsService.checkout(req.user!.userId, req.body as CheckoutBody);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message:
            result.outcome === "FAILED"
                ? "Checkout session created (declined-card simulation)."
                : "Checkout session created. Confirm it through the simulated Stripe webhook.",
        data: result,
    });
});

const createIntent = catchAsync(async (req: Request, res: Response) => {
    const result = await paymentsService.createPaymentIntent(
        req.user!.userId,
        req.body as CreateIntentBody,
    );
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Stripe PaymentIntent created.",
        data: result,
    });
});

const confirmIntent = catchAsync(async (req: Request, res: Response) => {
    const result = await paymentsService.confirmPaymentIntent(
        req.user!.userId,
        req.body as ConfirmIntentBody,
    );
    sendResponse(res, {
        status: status.OK,
        success: result.success,
        message: result.message,
        data: {
            verified: true,
            outcome: result.outcome,
            payment: result.payment,
            booking: result.booking,
        },
    });
});

const webhook = catchAsync(async (req: Request, res: Response) => {
    const body = req.body as WebhookBody;
    const headerToken = req.header("x-availcore-signature") ?? req.header("stripe-signature") ?? undefined;
    const token = body?.token ?? headerToken;
    if (!token) {
        throw new AppError(status.BAD_REQUEST, "Missing webhook signature.");
    }

    const result = await paymentsService.webhook(token);
    sendResponse(res, {
        status: status.OK,
        success: result.success,
        message: result.message,
        data: {
            verified: true,
            outcome: result.outcome,
            payment: result.payment,
            booking: result.booking,
        },
    });
});

const list = catchAsync(async (req: Request, res: Response) => {
    const result = await paymentsService.listPayments(
        actorOf(req),
        req.query as unknown as PaymentListQuery,
    );
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Payments retrieved successfully.",
        data: result.items,
        meta: result.meta,
    });
});

const get = catchAsync(async (req: Request, res: Response) => {
    const payment = await paymentsService.getPayment(actorOf(req), String(req.params.id));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Payment retrieved successfully.",
        data: payment,
    });
});

const stats = catchAsync(async (req: Request, res: Response) => {
    const result = await paymentsService.getPaymentStats(actorOf(req));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Payment statistics retrieved successfully.",
        data: result,
    });
});

export const paymentsController = {
    checkout,
    createIntent,
    confirmIntent,
    webhook,
    list,
    get,
    stats,
};
