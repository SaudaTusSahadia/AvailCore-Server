/** Server-side equivalents of `client/lib/analytics.ts` helpers. */

export type DatedValue = { date: string | Date; value: number };
export type MonthlyPoint = { label: string; value: number };

function monthKey(date: Date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Buckets dated values into the last `months` calendar months (oldest → newest). */
export function buildMonthlySeries(entries: DatedValue[], months = 6): MonthlyPoint[] {
    const now = new Date();
    const buckets: Array<{ key: string; label: string; value: number }> = [];
    for (let offset = months - 1; offset >= 0; offset -= 1) {
        const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        buckets.push({
            key: monthKey(date),
            label: new Intl.DateTimeFormat("en-GB", { month: "short" }).format(date),
            value: 0,
        });
    }
    const index = new Map(buckets.map((bucket, i) => [bucket.key, i]));
    for (const entry of entries) {
        const date = entry.date instanceof Date ? entry.date : new Date(entry.date);
        if (Number.isNaN(date.getTime())) continue;
        const position = index.get(monthKey(date));
        if (position === undefined) continue;
        buckets[position]!.value += entry.value;
    }
    return buckets.map(({ label, value }) => ({ label, value: Math.round(value) }));
}

export function isSameMonth(value: string | Date, reference: Date = new Date()): boolean {
    const date = value instanceof Date ? value : new Date(value);
    return date.getFullYear() === reference.getFullYear() && date.getMonth() === reference.getMonth();
}

export const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
