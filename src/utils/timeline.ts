import type { Prisma } from "../../generated/prisma/client";
import type { TimelineEventDTO } from "../interfaces/domain.interface";
import { parseTimeline } from "./mappers";

/** Appends an event to a booking's JSON timeline and returns the new array. */
export function appendTimeline(
    current: Prisma.JsonValue,
    event: TimelineEventDTO,
): Prisma.InputJsonValue {
    const events = parseTimeline(current);
    events.push(event);
    return events as unknown as Prisma.InputJsonValue;
}

export function initialTimeline(nowIso: string): Prisma.InputJsonValue {
    const events: TimelineEventDTO[] = [{ status: "CREATED", label: "Booking requested", at: nowIso }];
    return events as unknown as Prisma.InputJsonValue;
}
