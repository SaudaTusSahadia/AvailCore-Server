import status from "http-status";
import type { Prisma } from "../../../generated/prisma/client";

import { prisma } from "../../lib/prisma";
import AppError from "../../errorHelpers/AppError";
import { toService } from "../../utils/mappers";
import { uniqueServiceSlug } from "../../utils/slug";
import { shortId } from "../../utils/refs";
import type { ServiceDTO } from "../../interfaces/domain.interface";
import type {
    ServiceInput,
    ServiceListQuery,
    ServiceSort,
} from "./services.type";

const serviceInclude = {
    category: true,
    provider: true,
} satisfies Prisma.ServiceInclude;

type ServiceWithRelations = Prisma.ServiceGetPayload<{ include: typeof serviceInclude }>;

const OPEN_SERVICE_BOOKING_STATUSES = ["PENDING", "ACCEPTED", "PAID"] as const;

function orderByFor(sort: ServiceSort): Prisma.ServiceOrderByWithRelationInput[] {
    switch (sort) {
        case "price-asc":
            return [{ price: "asc" }, { createdAt: "desc" }];
        case "price-desc":
            return [{ price: "desc" }, { createdAt: "desc" }];
        case "rating":
            return [{ provider: { rating: "desc" } }, { createdAt: "desc" }];
        case "newest":
        default:
            return [{ createdAt: "desc" }];
    }
}

function buildListWhere(query: ServiceListQuery): Prisma.ServiceWhereInput {
    const where: Prisma.ServiceWhereInput = { status: "ACTIVE" };
    const and: Prisma.ServiceWhereInput[] = [];

    if (query.category) {
        and.push({
            OR: [{ categoryId: query.category }, { category: { slug: query.category } }],
        });
    }
    if (query.providerId) {
        where.providerId = query.providerId;
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
        where.price = {
            ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
            ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
        };
    }
    if (query.area) {
        where.areas = { has: query.area };
    }
    if (query.search) {
        const search = query.search;
        and.push({
            OR: [
                { title: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
                { category: { name: { contains: search, mode: "insensitive" } } },
                { provider: { name: { contains: search, mode: "insensitive" } } },
                { provider: { businessName: { contains: search, mode: "insensitive" } } },
            ],
        });
    }
    if (and.length > 0) where.AND = and;
    return where;
}

const listServices = async (
    query: ServiceListQuery,
): Promise<{ items: ServiceDTO[]; meta: { page: number; limit: number; total: number; totalPages: number } }> => {
    const where = buildListWhere(query);
    const skip = (query.page - 1) * query.limit;

    const [total, services] = await prisma.$transaction([
        prisma.service.count({ where }),
        prisma.service.findMany({
            where,
            include: serviceInclude,
            orderBy: orderByFor(query.sort),
            skip,
            take: query.limit,
        }),
    ]);

    return {
        items: services.map(toService),
        meta: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / query.limit)),
        },
    };
};

const featuredServices = async (limit: number): Promise<ServiceDTO[]> => {
    const services = await prisma.service.findMany({
        where: { status: "ACTIVE" },
        include: serviceInclude,
        orderBy: [{ provider: { rating: "desc" } }, { createdAt: "desc" }],
        take: limit,
    });
    return services.map(toService);
};

const getService = async (idOrSlug: string): Promise<ServiceDTO> => {
    const service = await prisma.service.findFirst({
        where: {
            status: "ACTIVE",
            OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        },
        include: serviceInclude,
    });
    if (!service) throw new AppError(status.NOT_FOUND, "Service not found.");
    return toService(service);
};

const listMyServices = async (providerId: string): Promise<ServiceDTO[]> => {
    const services = await prisma.service.findMany({
        where: { providerId },
        include: serviceInclude,
        orderBy: [{ updatedAt: "desc" }],
    });
    return services.map(toService);
};

const assertCategory = async (categoryId: string) => {
    const category = await prisma.category.findFirst({ where: { id: categoryId, isActive: true } });
    if (!category) throw new AppError(status.BAD_REQUEST, "Category not found.");
    return category;
};

const createService = async (providerId: string, input: ServiceInput): Promise<ServiceDTO> => {
    const provider = await prisma.user.findUnique({ where: { id: providerId } });
    if (!provider) throw new AppError(status.NOT_FOUND, "Account not found.");
    if (provider.appRole !== "PROVIDER") {
        throw new AppError(status.FORBIDDEN, "Provider access is required.");
    }
    await assertCategory(input.categoryId);

    const service = await prisma.$transaction(async (tx) => {
        const slug = await uniqueServiceSlug(tx.service, input.title);
        return tx.service.create({
            data: {
                id: shortId("s"),
                title: input.title.trim(),
                slug,
                description: input.description.trim(),
                price: input.price,
                duration: input.duration,
                image: input.image.trim() || null,
                areas: input.areas.length > 0 ? input.areas : ["Dhaka"],
                highlights: input.highlights,
                status: input.status,
                providerId,
                categoryId: input.categoryId,
            },
            include: serviceInclude,
        });
    });

    return toService(service);
};

const updateService = async (providerId: string, serviceId: string, input: ServiceInput): Promise<ServiceDTO> => {
    const existing = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!existing) throw new AppError(status.NOT_FOUND, "Service not found.");
    if (existing.providerId !== providerId) {
        throw new AppError(status.FORBIDDEN, "You can only edit your own services.");
    }
    await assertCategory(input.categoryId);

    const updated = await prisma.$transaction(async (tx) => {
        const slug = await uniqueServiceSlug(tx.service, input.title, serviceId);
        return tx.service.update({
            where: { id: serviceId },
            data: {
                title: input.title.trim(),
                slug,
                description: input.description.trim(),
                price: input.price,
                duration: input.duration,
                image: input.image.trim() || null,
                areas: input.areas.length > 0 ? input.areas : ["Dhaka"],
                highlights: input.highlights,
                status: input.status,
                categoryId: input.categoryId,
            },
            include: serviceInclude,
        });
    });

    return toService(updated);
};

const deleteService = async (providerId: string, serviceId: string): Promise<{ success: true }> => {
    const existing = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!existing) throw new AppError(status.NOT_FOUND, "Service not found.");
    if (existing.providerId !== providerId) {
        throw new AppError(status.FORBIDDEN, "You can only delete your own services.");
    }

    const blocking = await prisma.booking.findFirst({
        where: {
            serviceId,
            status: { in: [...OPEN_SERVICE_BOOKING_STATUSES] },
        },
        select: { ref: true },
    });
    if (blocking) {
        throw new AppError(
            status.CONFLICT,
            `This service has an open booking (${blocking.ref}). Resolve it before deleting the service.`,
        );
    }

    await prisma.service.delete({ where: { id: serviceId } });
    return { success: true };
};

export type { ServiceWithRelations };
export const servicesService = {
    listServices,
    featuredServices,
    getService,
    listMyServices,
    createService,
    updateService,
    deleteService,
};
