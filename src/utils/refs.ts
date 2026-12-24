import crypto from "node:crypto";

type DbClient = {
    booking: { findMany: (args: { select: { ref: true } }) => Promise<Array<{ ref: string }>> };
    payment: { findMany: (args: { select: { ref: true } }) => Promise<Array<{ ref: string }>> };
};

const numericSuffix = (ref: string, prefix: string, fallback: number): number => {
    if (!ref.startsWith(prefix)) return fallback;
    const parsed = Number(ref.slice(prefix.length));
    return Number.isFinite(parsed) ? parsed : fallback;
};

/** Next `AC-####` reference, one above the highest existing booking reference. */
export async function nextBookingRef(db: DbClient): Promise<string> {
    const rows = await db.booking.findMany({ select: { ref: true } });
    const highest = rows.reduce((max, row) => Math.max(max, numericSuffix(row.ref, "AC-", 2400)), 2400);
    return `AC-${highest + 1}`;
}

/** Next `PAY-####` reference, following the frontend's `9100 + count + 1` convention. */
export async function nextPaymentRef(db: DbClient): Promise<string> {
    const rows = await db.payment.findMany({ select: { ref: true } });
    const highest = rows.reduce((max, row) => Math.max(max, numericSuffix(row.ref, "PAY-", 9100)), 9100);
    return `PAY-${Math.max(highest + 1, 9101 + rows.length)}`;
}

export function shortId(prefix: string): string {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function stripePaymentIntentId(): string {
    return `pi_3Q${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
}
