import { Response } from "express";

export interface ResponseMeta {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    [key: string]: unknown;
}

interface IResponseData<T> {
    status: number;
    success: boolean;
    message: string;
    data?: T;
    meta?: ResponseMeta;
}

export const sendResponse = <T>(res: Response, responseData: IResponseData<T>) => {
    res.status(responseData.status).json({
        success: responseData.success,
        message: responseData.message,
        data: responseData.data,
        ...(responseData.meta ? { meta: responseData.meta } : {}),
    });
};
