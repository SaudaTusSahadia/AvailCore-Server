import { z } from "zod";

const areasField = z.preprocess(
    (value) => {
        if (value === undefined || value === null) return ["Dhaka"];
        if (typeof value === "string") {
            return value
                .split(",")
                .map((part) => part.trim())
                .filter(Boolean);
        }
        if (Array.isArray(value)) {
            const cleaned = value
                .filter((item): item is string => typeof item === "string")
                .map((item) => item.trim())
                .filter(Boolean);
            return cleaned.length > 0 ? cleaned : ["Dhaka"];
        }
        return value;
    },
    z
        .array(
            z
                .string()
                .min(2, "Each area must be at least 2 characters.")
                .max(60, "Keep each area under 60 characters."),
        )
        .min(1, "Add at least one area you cover.")
        .max(12, "List up to 12 areas.")
        .default(["Dhaka"]),
);

const highlightsField = z.preprocess(
    (value) => {
        if (value === undefined || value === null) return [];
        if (typeof value === "string") {
            return value
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean);
        }
        if (Array.isArray(value)) {
            return value
                .filter((item): item is string => typeof item === "string")
                .map((item) => item.trim())
                .filter(Boolean);
        }
        return value;
    },
    z
        .array(z.string().max(90, "Keep each highlight under 90 characters."))
        .max(8, "Add up to 8 highlights.")
        .default([]),
);

export const serviceBodySchema = z.object({
    title: z
        .string({ error: "Give the service a clear title." })
        .trim()
        .min(4, "Give the service a clear title of at least 4 characters.")
        .max(80, "Keep the title under 80 characters."),
    categoryId: z.string({ error: "Choose a category." }).trim().min(1, "Choose the category this service belongs to."),
    description: z
        .string({ error: "Describe the service." })
        .trim()
        .min(20, "Describe the service in at least 20 characters so customers know what's included.")
        .max(1200, "Keep the description under 1,200 characters."),
    price: z.coerce
        .number({ error: "Enter a valid price." })
        .refine((value) => Number.isFinite(value), "Enter a valid price.")
        .refine((value) => Number.isInteger(value), "Use a whole number, like 2500.")
        .min(100, "Price must be at least ৳100.")
        .max(500000, "Keep the price at or under ৳5,00,000."),
    duration: z.coerce
        .number({ error: "Choose how long a visit takes." })
        .int("Choose a whole number of minutes.")
        .min(30, "Duration must be at least 30 minutes.")
        .max(720, "Keep the duration at or under 12 hours."),
    areas: areasField,
    highlights: highlightsField,
    image: z
        .string()
        .trim()
        .max(500, "Keep the image URL under 500 characters.")
        .refine((value) => value === "" || /^https?:\/\//.test(value) || value.startsWith("/"), {
            message: "Use a full https:// image URL or a local path starting with /.",
        })
        .optional()
        .default(""),
    status: z.enum(["ACTIVE", "INACTIVE"], { error: "Status must be ACTIVE or INACTIVE." }).optional().default("ACTIVE"),
});

export const createServiceSchema = z.object({ body: serviceBodySchema });
export const updateServiceSchema = z.object({ body: serviceBodySchema });

const optionalNumber = (label: string) =>
    z.preprocess(
        (value) => (value === "" || value === undefined || value === null ? undefined : value),
        z.coerce.number({ error: `${label} must be a number.` }).min(0, `${label} cannot be negative.`).optional(),
    );

export const serviceListQuerySchema = z.object({
    query: z.object({
        search: z.string().trim().max(120).optional(),
        category: z.string().trim().max(120).optional(),
        providerId: z.string().trim().max(120).optional(),
        minPrice: optionalNumber("Minimum price"),
        maxPrice: optionalNumber("Maximum price"),
        area: z.string().trim().max(80).optional(),
        sort: z.enum(["newest", "price-asc", "price-desc", "rating"]).optional().default("newest"),
        page: z.coerce.number().int().min(1).optional().default(1),
        limit: z.coerce.number().int().min(1).max(50).optional().default(6),
    }),
});

export const featuredQuerySchema = z.object({
    query: z.object({
        limit: z.coerce.number().int().min(1).max(24).optional().default(6),
    }),
});

export const serviceIdParamSchema = z.object({
    params: z.object({
        id: z.string().trim().min(1, "Service identifier is required."),
    }),
});

export const updateServiceRequestSchema = z.object({
    params: z.object({
        id: z.string().trim().min(1, "Service identifier is required."),
    }),
    body: serviceBodySchema,
});
