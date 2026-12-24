import type { ServiceStatus } from "../../../generated/prisma/enums";

export type ServiceStatusInput = ServiceStatus;

export interface ServiceInput {
    title: string;
    categoryId: string;
    description: string;
    price: number;
    duration: number;
    areas: string[];
    highlights: string[];
    image: string;
    status: ServiceStatusInput;
}

export type ServiceSort = "newest" | "price-asc" | "price-desc" | "rating";

export interface ServiceListQuery {
    search?: string | undefined;
    category?: string | undefined;
    providerId?: string | undefined;
    minPrice?: number | undefined;
    maxPrice?: number | undefined;
    area?: string | undefined;
    sort: ServiceSort;
    page: number;
    limit: number;
}
