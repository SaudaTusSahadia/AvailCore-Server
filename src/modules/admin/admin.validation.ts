import { z } from "zod";

const userIdParam = z.object({
    id: z.string().trim().min(1, "User identifier is required."),
});

const serviceIdParam = z.object({
    id: z.string().trim().min(1, "Service identifier is required."),
});

const paymentIdParam = z.object({
    id: z.string().trim().min(1, "Payment identifier is required."),
});

const page = z.coerce.number().int().min(1).optional().default(1);
const limit = z.coerce.number().int().min(1).max(50).optional().default(10);

export const adminUsersQuerySchema = z.object({
    query: z.object({
        search: z.string().trim().max(120).optional(),
        role: z.enum(["CUSTOMER", "PROVIDER", "ADMIN"]).optional(),
        blocked: z.preprocess(
            (value) => (value === "true" ? true : value === "false" ? false : value),
            z.boolean().optional(),
        ),
        page,
        limit,
    }),
});

export const updateUserRoleSchema = z.object({
    params: userIdParam,
    body: z.object({
        role: z.enum(["CUSTOMER", "PROVIDER", "ADMIN"], {
            error: "Role must be CUSTOMER, PROVIDER or ADMIN.",
        }),
    }),
});

export const setUserBlockedSchema = z.object({
    params: userIdParam,
    body: z.object({
        blocked: z.boolean({ error: "blocked must be true or false." }),
    }),
});

export const adminServicesQuerySchema = z.object({
    query: z.object({
        search: z.string().trim().max(120).optional(),
        status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
        categoryId: z.string().trim().max(120).optional(),
        providerId: z.string().trim().max(120).optional(),
        page,
        limit,
    }),
});

export const setServiceStatusSchema = z.object({
    params: serviceIdParam,
    body: z.object({
        status: z.enum(["ACTIVE", "INACTIVE"], {
            error: "Status must be ACTIVE or INACTIVE.",
        }),
    }),
});

export const adminBookingsQuerySchema = z.object({
    query: z.object({
        status: z
            .enum(["PENDING", "ACCEPTED", "PAID", "COMPLETED", "REJECTED", "CANCELLED"])
            .optional(),
        customerId: z.string().trim().max(120).optional(),
        providerId: z.string().trim().max(120).optional(),
        serviceId: z.string().trim().max(120).optional(),
        search: z.string().trim().max(120).optional(),
        page,
        limit,
    }),
});

export const adminPaymentsQuerySchema = z.object({
    query: z.object({
        status: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
        refundState: z.enum(["NONE", "REQUESTED", "REFUNDED"]).optional(),
        bookingId: z.string().trim().max(120).optional(),
        search: z.string().trim().max(120).optional(),
        page,
        limit,
    }),
});

export const adminPaymentIdParamSchema = z.object({
    params: paymentIdParam,
});

export const adminServiceIdParamSchema = z.object({
    params: serviceIdParam,
});

export const adminUserIdParamSchema = z.object({
    params: userIdParam,
});
