import { z } from "zod";

export const categoryIdParamSchema = z.object({
    params: z.object({
        idOrSlug: z.string().trim().min(1, "Category identifier is required."),
    }),
});
