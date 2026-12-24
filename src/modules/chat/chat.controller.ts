import { Request, Response } from "express";
import status from "http-status";

import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { chatService } from "./chat.service";
import type { ChatMessageBody } from "./chat.type";

const message = catchAsync(async (req: Request, res: Response) => {
    const { message: text, history } = req.body as ChatMessageBody;
    const guest = chatService.readGuestState(req);
    const result = await chatService.sendMessage({
        message: text,
        history,
        user: req.user,
        guest,
    });

    if (!req.user && result.guest) {
        chatService.writeGuestCookie(res, guest.guestId, result.guest.used);
    }

    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Assistant replied successfully.",
        data: result,
    });
});

const chatStatus = catchAsync(async (req: Request, res: Response) => {
    const guest = chatService.readGuestState(req);
    const data = chatService.getChatStatus(req.user, guest.used);

    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Chat status retrieved successfully.",
        data,
    });
});

export const chatController = {
    message,
    status: chatStatus,
};
