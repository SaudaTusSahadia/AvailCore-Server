import { Request, Response } from "express";
import status from "http-status";

import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { uploadImageToImgbb } from "./uploads.service";

const image = catchAsync(async (req: Request, res: Response) => {
    const result = await uploadImageToImgbb(req.file as Express.Multer.File);
    sendResponse(res, {
        status: status.CREATED,
        success: true,
        message: "Image uploaded successfully.",
        data: result,
    });
});

export const uploadsController = {
    image,
};
