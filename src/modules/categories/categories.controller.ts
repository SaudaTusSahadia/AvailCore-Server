import { Request, Response } from "express";
import status from "http-status";

import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { categoriesService } from "./categories.service";

const list = catchAsync(async (_req: Request, res: Response) => {
    const categories = await categoriesService.listCategories();
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Categories retrieved successfully.",
        data: categories,
        meta: { total: categories.length },
    });
});

const get = catchAsync(async (req: Request, res: Response) => {
    const category = await categoriesService.getCategory(String(req.params.idOrSlug));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Category retrieved successfully.",
        data: category,
    });
});

export const categoriesController = { list, get };
