import { Request, Response } from "express";
import status from "http-status";

import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { bookingsService } from "./bookings.service";
import type { BookingActor, BookingListQuery, CreateBookingBody, RejectBookingBody } from "./bookings.type";

const actorOf = (req: Request): BookingActor => ({
    userId: req.user!.userId,
    role: req.user!.role,
});

const create = catchAsync(async (req: Request, res: Response) => {
    const booking = await bookingsService.createBooking(req.user!.userId, req.body as CreateBookingBody);
    sendResponse(res, {
        status: status.CREATED,
        success: true,
        message: "Booking requested. The provider will respond shortly.",
        data: booking,
    });
});

const list = catchAsync(async (req: Request, res: Response) => {
    const result = await bookingsService.listBookings(
        actorOf(req),
        req.query as unknown as BookingListQuery,
    );
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Bookings retrieved successfully.",
        data: result.items,
        meta: result.meta,
    });
});

const get = catchAsync(async (req: Request, res: Response) => {
    const booking = await bookingsService.getBooking(actorOf(req), String(req.params.id));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Booking retrieved successfully.",
        data: booking,
    });
});

const accept = catchAsync(async (req: Request, res: Response) => {
    const booking = await bookingsService.acceptBooking(req.user!.userId, String(req.params.id));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Booking accepted. The customer can now pay.",
        data: booking,
    });
});

const reject = catchAsync(async (req: Request, res: Response) => {
    const booking = await bookingsService.rejectBooking(
        req.user!.userId,
        String(req.params.id),
        (req.body as RejectBookingBody).note,
    );
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Booking declined.",
        data: booking,
    });
});

const complete = catchAsync(async (req: Request, res: Response) => {
    const booking = await bookingsService.completeBooking(req.user!.userId, String(req.params.id));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Booking marked as completed.",
        data: booking,
    });
});

const cancel = catchAsync(async (req: Request, res: Response) => {
    const result = await bookingsService.cancelBooking(req.user!.userId, String(req.params.id));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: result.refundEligible
            ? "Booking cancelled. Your refund request has been submitted."
            : "Booking cancelled.",
        data: result,
    });
});

const stats = catchAsync(async (req: Request, res: Response) => {
    const result = await bookingsService.getBookingStats(actorOf(req));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Booking statistics retrieved successfully.",
        data: result,
    });
});

export const bookingsController = {
    create,
    list,
    get,
    accept,
    reject,
    complete,
    cancel,
    stats,
};
