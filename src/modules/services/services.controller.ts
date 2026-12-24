import { Request, Response } from "express";
import status from "http-status";

import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { servicesService } from "./services.service";
import type { ServiceInput, ServiceListQuery } from "./services.type";

const list = catchAsync(async (req: Request, res: Response) => {
    const result = await servicesService.listServices(req.query as unknown as ServiceListQuery);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Services retrieved successfully.",
        data: result.items,
        meta: result.meta,
    });
});

const featured = catchAsync(async (req: Request, res: Response) => {
    const { limit } = req.query as unknown as { limit: number };
    const services = await servicesService.featuredServices(limit);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Featured services retrieved successfully.",
        data: services,
        meta: { total: services.length },
    });
});

const get = catchAsync(async (req: Request, res: Response) => {
    const service = await servicesService.getService(String(req.params.id));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Service retrieved successfully.",
        data: service,
    });
});

const mine = catchAsync(async (req: Request, res: Response) => {
    const services = await servicesService.listMyServices(req.user!.userId);
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Your services retrieved successfully.",
        data: services,
        meta: { total: services.length },
    });
});

const create = catchAsync(async (req: Request, res: Response) => {
    const service = await servicesService.createService(req.user!.userId, req.body as ServiceInput);
    sendResponse(res, {
        status: status.CREATED,
        success: true,
        message: "Service created successfully.",
        data: service,
    });
});

const update = catchAsync(async (req: Request, res: Response) => {
    const service = await servicesService.updateService(
        req.user!.userId,
        String(req.params.id),
        req.body as ServiceInput,
    );
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Service updated successfully.",
        data: service,
    });
});

const remove = catchAsync(async (req: Request, res: Response) => {
    const result = await servicesService.deleteService(req.user!.userId, String(req.params.id));
    sendResponse(res, {
        status: status.OK,
        success: true,
        message: "Service deleted successfully.",
        data: result,
    });
});

export const servicesController = {
    list,
    featured,
    get,
    mine,
    create,
    update,
    remove,
};
