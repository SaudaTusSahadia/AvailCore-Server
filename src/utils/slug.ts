/** URL-safe slug used for services and categories. Mirrors `client/lib/format.ts`. */
export function slugify(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}

type SlugLookup = {
    findMany: (args: { where: { slug: { in: string[] } }; select: { slug: true; id: true } }) => Promise<
        Array<{ slug: string; id: string }>
    >;
};

/**
 * Produces a slug that is unique among services (excluding `ignoreId` on update).
 * Mirrors the `title`, `title-2`, `title-3` convention used by the frontend.
 */
export async function uniqueServiceSlug(db: SlugLookup, title: string, ignoreId?: string): Promise<string> {
    const base = slugify(title) || "service";
    const candidates: string[] = [base];
    for (let i = 2; i <= 100; i += 1) candidates.push(`${base}-${i}`);

    const taken = await db.findMany({
        where: { slug: { in: candidates } },
        select: { slug: true, id: true },
    });
    const takenSet = new Set(taken.filter((row) => row.id !== ignoreId).map((row) => row.slug));
    const free = candidates.find((candidate) => !takenSet.has(candidate));
    if (free) return free;

    // Extremely unlikely fallback: suffix with a timestamp.
    return `${base}-${Date.now()}`;
}
