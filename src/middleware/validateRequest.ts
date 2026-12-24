import { NextFunction, Request, Response } from "express";
import z from "zod";

type RequestSchema = z.ZodType<{
    body?: unknown;
    params?: unknown;
    query?: unknown;
    cookies?: unknown;
}>;

/**
 * Validates request parts against a Zod schema shaped like:
 *
 *   z.object({
 *     body: createBookingSchema,
 *     params: idParamSchema,
 *     query: listQuerySchema,
 *   })
 *
 * Every key is optional. Parsed values are written back to the request so
 * controllers receive typed, coerced and stripped data.
 */
export const validateRequest = (schema: RequestSchema) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            const parsed = await schema.parseAsync({
                body: req.body ?? {},
                params: req.params ?? {},
                query: req.query ?? {},
                cookies: req.cookies ?? {},
            });

            if (parsed.body !== undefined) {
                req.body = parsed.body;
            }
            if (parsed.params !== undefined) {
                Object.defineProperty(req, "params", {
                    value: parsed.params,
                    writable: true,
                    configurable: true,
                });
            }
            if (parsed.query !== undefined) {
                // Express 5 exposes req.query as a getter, so assign via defineProperty.
                Object.defineProperty(req, "query", {
                    value: parsed.query,
                    writable: true,
                    configurable: true,
                });
            }
            if (parsed.cookies !== undefined) {
                req.cookies = parsed.cookies as Record<string, string>;
            }

            next();
        } catch (error: unknown) {
            next(error);
        }
    };
};
