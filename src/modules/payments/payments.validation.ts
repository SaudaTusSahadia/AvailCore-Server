import { z } from "zod";

export const checkoutSchema = z.object({
    body: z.object({
        bookingId: z.string({ error: "Choose a booking to pay for." }).trim().min(1, "Choose a booking to pay for."),
        simulateFailure: z.boolean().optional().default(false),
        cardLast4: z
            .string()
            .trim()
            .regex(/^\d{4}$/, "The card's last 4 digits must be 4 numbers.")
            .optional(),
    }),
});

export const webhookSchema = z.object({
    body: z.object({
        token: z.string().trim().min(1, "Missing webhook signature.").optional(),
    }),
});

export const createIntentSchema = z.object({
    body: z.object({
        bookingId: z.string({ error: "Choose a booking to pay for." }).trim().min(1, "Choose a booking to pay for."),
    }),
});

export const confirmIntentSchema = z.object({
    body: z.object({
        paymentIntentId: z
            .string({ error: "Missing Stripe payment intent." })
            .trim()
            .min(3, "Missing Stripe payment intent.")
            .max(120, "Invalid Stripe payment intent."),
        bookingId: z.string().trim().max(120).optional(),
    }),
});

export const paymentListQuerySchema = z.object({
    query: z.object({
        status: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
        refundState: z.enum(["NONE", "REQUESTED", "REFUNDED"]).optional(),
        bookingId: z.string().trim().max(120).optional(),
        page: z.coerce.number().int().min(1).optional().default(1),
        limit: z.coerce.number().int().min(1).max(50).optional().default(10),
    }),
});

export const paymentIdParamSchema = z.object({
    params: z.object({
        id: z.string().trim().min(1, "Payment identifier is required."),
    }),
});
