import { z } from "zod";

const bookingIdParam = z.object({
    id: z.string().trim().min(1, "Booking identifier is required."),
});

export const createBookingSchema = z.object({
    body: z.object({
        serviceId: z.string({ error: "Choose a service to book." }).trim().min(1, "Choose a service to book."),
        scheduledAt: z
            .string({ error: "Choose a date and time for the visit." })
            .trim()
            .min(1, "Choose a date and time for the visit.")
            .refine((value) => !Number.isNaN(Date.parse(value)), "Choose a valid date and time."),
        address: z
            .string({ error: "Add the service address." })
            .trim()
            .min(10, "Add a complete address (at least 10 characters).")
            .max(240, "Keep the address under 240 characters."),
        notes: z.string().trim().max(300, "Keep notes under 300 characters.").optional().default(""),
    }),
});

export const bookingListQuerySchema = z.object({
    query: z.object({
        status: z
            .enum(["PENDING", "ACCEPTED", "PAID", "COMPLETED", "REJECTED", "CANCELLED"])
            .optional(),
        serviceId: z.string().trim().max(120).optional(),
        search: z.string().trim().max(120).optional(),
        sort: z.enum(["newest", "oldest", "scheduled-asc", "scheduled-desc"]).optional().default("newest"),
        page: z.coerce.number().int().min(1).optional().default(1),
        limit: z.coerce.number().int().min(1).max(50).optional().default(10),
    }),
});

export const bookingIdParamSchema = z.object({
    params: bookingIdParam,
});

export const rejectBookingSchema = z.object({
    params: bookingIdParam,
    body: z.object({
        note: z
            .string({ error: "Add a short note so the customer knows why." })
            .trim()
            .min(3, "Add a short note so the customer knows why.")
            .max(240, "Keep the note under 240 characters."),
    }),
});
