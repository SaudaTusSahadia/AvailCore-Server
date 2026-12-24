import status from "http-status";
import z from "zod";
import { TErrorResponse, TErrorSources } from "../interfaces/error.interface";

export const handleZodError = (err: z.ZodError): TErrorResponse => {
    const statusCode = status.BAD_REQUEST;
    const message = "Validation failed. Please check the highlighted fields.";
    const errorSources: TErrorSources[] = [];

    err.issues.forEach((issue) => {
        errorSources.push({
            path: issue.path.join(" => "),
            message: issue.message,
        });
    });

    return {
        success: false,
        message,
        errorSources,
        statusCode,
    };
};
