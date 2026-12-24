import status from "http-status";

import { prisma } from "../../lib/prisma";
import AppError from "../../errorHelpers/AppError";
import { toCategory } from "../../utils/mappers";
import type { CategoryWithCount } from "./categories.type";

const activeServiceCount = {
    _count: { select: { services: { where: { status: "ACTIVE" as const } } } },
};

const listCategories = async (): Promise<CategoryWithCount[]> => {
    const categories = await prisma.category.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        include: activeServiceCount,
    });
    return categories.map((category) => ({
        ...toCategory(category),
        serviceCount: category._count.services,
    }));
};

const getCategory = async (idOrSlug: string): Promise<CategoryWithCount> => {
    const category = await prisma.category.findFirst({
        where: {
            isActive: true,
            OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        },
        include: activeServiceCount,
    });
    if (!category) throw new AppError(status.NOT_FOUND, "Category not found.");
    return { ...toCategory(category), serviceCount: category._count.services };
};

export const categoriesService = {
    listCategories,
    getCategory,
};
