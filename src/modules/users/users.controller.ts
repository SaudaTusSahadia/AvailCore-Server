import { Request, Response } from "express";
import status from "http-status";

import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { usersService } from "./users.service";
import type { ChangePasswordBody, TotpCodeBody, UpdateProfileBody } from "./users.type";

const getMe = catchAsync(async (req: Request, res: Response) => {
    const user = await usersService.getMe(req.user!.userId);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Profile retrieved successfully.",
        data: { user },
    });
});

const updateMe = catchAsync(async (req: Request, res: Response) => {
    const user = await usersService.updateProfile(req.user!.userId, req.body as UpdateProfileBody);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Profile updated successfully.",
        data: { user },
    });
});

const changePassword = catchAsync(async (req: Request, res: Response) => {
    const result = await usersService.changePassword(req.user!.userId, req.body as ChangePasswordBody);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Password updated successfully.",
        data: result,
    });
});

const beginTotpSetup = catchAsync(async (req: Request, res: Response) => {
    const result = await usersService.beginTotpSetup(req.user!.userId);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Scan or copy the setup key, then confirm with a 6-digit code.",
        data: result,
    });
});

const confirmTotpSetup = catchAsync(async (req: Request, res: Response) => {
    const user = await usersService.confirmTotpSetup(req.user!.userId, (req.body as TotpCodeBody).code);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Two-factor authentication is now on.",
        data: { user },
    });
});

const disableTotp = catchAsync(async (req: Request, res: Response) => {
    const user = await usersService.disableTotp(req.user!.userId, (req.body as TotpCodeBody).code);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Two-factor authentication is now off.",
        data: { user },
    });
});

export const usersController = {
    getMe,
    updateMe,
    changePassword,
    beginTotpSetup,
    confirmTotpSetup,
    disableTotp,
};
