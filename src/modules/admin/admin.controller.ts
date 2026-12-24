import { Request, Response } from "express";
import status from "http-status";

import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { adminService } from "./admin.service";
import type {
    AdminBookingsQuery,
    AdminPaymentsQuery,
    AdminServicesQuery,
    AdminUsersQuery,
} from "./admin.type";
import type { AppRole, ServiceStatus } from "../../../generated/prisma/enums";

const overview = catchAsync(async (_req: Request, res: Response) => {
    const data = await adminService.getOverview();
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Admin overview retrieved successfully.",
        data,
    });
});

const listUsers = catchAsync(async (req: Request, res: Response) => {
    const result = await adminService.listUsers(req.query as unknown as AdminUsersQuery);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Users retrieved successfully.",
        data: result.items,
        meta: result.meta,
    });
});

const updateUserRole = catchAsync(async (req: Request, res: Response) => {
    const { role } = req.body as { role: AppRole };
    const user = await adminService.updateUserRole(req.user!.userId, String(req.params.id), role);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: `Role updated to ${role}.`,
        data: user,
    });
});

const setUserBlocked = catchAsync(async (req: Request, res: Response) => {
    const { blocked } = req.body as { blocked: boolean };
    const user = await adminService.setUserBlocked(req.user!.userId, String(req.params.id), blocked);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: blocked ? "User blocked. Their sessions were signed out." : "User unblocked.",
        data: user,
    });
});

const listServices = catchAsync(async (req: Request, res: Response) => {
    const result = await adminService.listServices(req.query as unknown as AdminServicesQuery);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Services retrieved successfully.",
        data: result.items,
        meta: result.meta,
    });
});

const setServiceStatus = catchAsync(async (req: Request, res: Response) => {
    const { status: nextStatus } = req.body as { status: ServiceStatus };
    const service = await adminService.setServiceStatus(String(req.params.id), nextStatus);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: nextStatus === "ACTIVE" ? "Service activated." : "Service deactivated.",
        data: service,
    });
});

const listBookings = catchAsync(async (req: Request, res: Response) => {
    const result = await adminService.listBookings(req.query as unknown as AdminBookingsQuery);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Bookings retrieved successfully.",
        data: result.items,
        meta: result.meta,
    });
});

const listPayments = catchAsync(async (req: Request, res: Response) => {
    const result = await adminService.listPayments(req.query as unknown as AdminPaymentsQuery);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Payments retrieved successfully.",
        data: result.items,
        meta: result.meta,
    });
});

const markRefundDone = catchAsync(async (req: Request, res: Response) => {
    const payment = await adminService.markRefundDone(String(req.params.id));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Refund marked as completed.",
        data: payment,
    });
});

export const adminController = {
    overview,
    listUsers,
    updateUserRole,
    setUserBlocked,
    listServices,
    setServiceStatus,
    listBookings,
    listPayments,
    markRefundDone,
};
