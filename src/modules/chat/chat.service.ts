import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import status from "http-status";

import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import type { AuthUser } from "../../middleware/checkAuth";
import { cookieUtils } from "../../utils/cookie";
import { jwtUtils } from "../../utils/jwt";
import { tokenUtils } from "../../utils/token";
import type {
    ChatAction,
    ChatHistoryMessage,
    ChatIntent,
    ChatMessageResult,
    ChatPriceBand,
    ChatQuery,
    ChatReply,
    ChatSort,
    ChatStatus,
    GuestUsage,
} from "./chat.type";

export const GUEST_CHAT_LIMIT = 3;
export const GUEST_CHAT_COOKIE = "availcore_chat_guest";
const GUEST_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

type GuestTokenPayload = {
    tokenType?: string;
    guestId?: string;
    count?: number;
};

export type GuestState = {
    guestId: string;
    used: number;
};

/* -------------------------------------------------------------------------- */
/*                              GUEST QUOTA COOKIE                            */
/* -------------------------------------------------------------------------- */

export function readGuestState(req: Request): GuestState {
    const token = cookieUtils.getCookie(req, GUEST_CHAT_COOKIE);
    if (!token) return { guestId: randomUUID(), used: 0 };

    const verified = jwtUtils.vefifyToken(token, envVars.ACCESS_TOKEN_SECRET);
    if (!verified.success || !verified.data) return { guestId: randomUUID(), used: 0 };

    const payload = verified.data as GuestTokenPayload;
    if (
        payload.tokenType !== "chat-guest" ||
        typeof payload.guestId !== "string" ||
        typeof payload.count !== "number" ||
        !Number.isFinite(payload.count)
    ) {
        return { guestId: randomUUID(), used: 0 };
    }

    return {
        guestId: payload.guestId,
        used: Math.max(0, Math.min(GUEST_CHAT_LIMIT, Math.floor(payload.count))),
    };
}

export function guestUsage(used: number): GuestUsage {
    const safe = Math.max(0, Math.min(GUEST_CHAT_LIMIT, used));
    return { used: safe, limit: GUEST_CHAT_LIMIT, remaining: Math.max(0, GUEST_CHAT_LIMIT - safe) };
}

export function writeGuestCookie(res: Response, guestId: string, used: number) {
    const token = jwtUtils.createToken(
        { tokenType: "chat-guest", guestId, count: used },
        envVars.ACCESS_TOKEN_SECRET,
        { expiresIn: "30d" },
    );
    cookieUtils.setCookie(res, GUEST_CHAT_COOKIE, token, {
        ...tokenUtils.baseCookieOptions,
        maxAge: GUEST_COOKIE_MAX_AGE_MS,
    });
}

/* -------------------------------------------------------------------------- */
/*                              STATIC KNOWLEDGE                              */
/* -------------------------------------------------------------------------- */

const CATEGORY_LABELS: Record<string, string> = {
    cleaning: "home cleaning",
    plumbing: "plumbing",
    electrical: "electrical repair",
    ac: "AC servicing",
    appliance: "appliance repair",
    painting: "painting",
    carpentry: "carpentry",
    pest: "pest control",
};

const CATEGORY_RULES: Array<{ category: string; pattern: RegExp }> = [
    {
        category: "cleaning",
        pattern:
            /\b(clean(ing|er)?|deep clean|house clean(ing)?|housekeep(ing)?|maid|kitchen clean|bathroom clean)\b/i,
    },
    {
        category: "plumbing",
        pattern:
            /\b(plumb(er|ing)?|leak(ing|age)?|pipe(s)?|tap|geyser|water heater|drain(age)?|sink|toilet|bathroom fitting(s)?)\b/i,
    },
    {
        category: "ac",
        pattern: /\b(ac|air ?condition(er|ing)?|aircon|air-con|cooling|gas refill|jet service|ac tune[- ]?up)\b/i,
    },
    {
        category: "appliance",
        pattern: /\b(appliance(s)?|washing machine|fridge|refrigerator|oven|microwave|dishwasher)\b/i,
    },
    {
        category: "electrical",
        pattern:
            /\b(electric(ian|al)?|wiring|switch(board)?|socket|fan|light(s)?|mcb|fuse|power outlet)\b/i,
    },
    {
        category: "painting",
        pattern: /\b(paint(ing|er)?|wall colou?r|texture finish|accent wall)\b/i,
    },
    {
        category: "carpentry",
        pattern: /\b(carpent(er|ry)?|shelf|shelves|cabinet|door|lock|furniture|woodwork)\b/i,
    },
    {
        category: "pest",
        pattern: /\b(pest(s)?|termite(s)?|cockroach(es)?|insect(s)?|mosquito(es)?|rodent(s)?|ant(s)?)\b/i,
    },
];

const SERVICE_PATTERN =
    /\b(service(s)?|book(ing)?|hire|clean(ing|er)?|deep clean|plumb(er|ing)?|leak|pipe|tap|geyser|electric(ian|al)?|wiring|switch|socket|fan|light|mcb|\bac\b|air ?condition(er|ing)?|aircon|cooling|gas refill|jet service|appliance|washing machine|fridge|refrigerator|paint(ing|er)?|carpent(er|ry)?|shelf|cabinet|door|lock|furniture|pest|termite|cockroach|insect|mosquito|rodent|repair|fix|maintenance|tune[- ]?up|installation|technician|professional|home help|help at home|sink|drain|toilet)\b/i;

const TERM_RULES: Array<[RegExp, string]> = [
    [/\bdeep clean(ing)?\b/i, "deep clean"],
    [/\bkitchen\b/i, "kitchen"],
    [/\bbathroom\b/i, "bathroom"],
    [/\bleak(ing|age)?\b/i, "leak"],
    [/\bpipe(s)?\b/i, "pipe"],
    [/\bgeyser|water heater\b/i, "geyser"],
    [/\bwiring\b/i, "wiring"],
    [/\bfan\b/i, "fan"],
    [/\bswitch(board)?\b/i, "switch"],
    [/\bmcb\b/i, "mcb"],
    [/\bgas refill\b/i, "gas refill"],
    [/\bjet service\b/i, "jet"],
    [/\bwashing machine\b/i, "washing machine"],
    [/\bfridge|refrigerator\b/i, "refrigerator"],
    [/\bwall\b/i, "wall"],
    [/\bshelf|shelves\b/i, "shelf"],
    [/\bcabinet\b/i, "cabinet"],
    [/\bdoor\b/i, "door"],
    [/\block\b/i, "lock"],
    [/\btermite\b/i, "termite"],
    [/\binterior\b/i, "interior"],
];

const AVAILABLE_AREAS = [
    "Dhanmondi",
    "Mohammadpur",
    "Jatrabari",
    "Bashundhara",
    "Uttara",
    "Lalmatia",
    "Banani",
    "Gulshan",
    "Baridhara",
    "Mohakhali",
    "Mirpur",
];

// Map unsupported areas to the nearest available service area (zero DB reads, zero AI tokens).
const NEAREST_AREA_MAP: Array<[string, string]> = [
    ["Old Dhaka", "Jatrabari"],
    ["New Market", "Dhanmondi"],
    ["Green Road", "Dhanmondi"],
    ["Badda", "Gulshan"],
    ["Rampura", "Gulshan"],
    ["Banasree", "Gulshan"],
    ["Aftabnagar", "Gulshan"],
    ["Niketan", "Gulshan"],
    ["Khilgaon", "Jatrabari"],
    ["Motijheel", "Jatrabari"],
    ["Wari", "Jatrabari"],
    ["Sayedabad", "Jatrabari"],
    ["Demra", "Jatrabari"],
    ["Paltan", "Jatrabari"],
    ["Kakrail", "Jatrabari"],
    ["Lalbagh", "Dhanmondi"],
    ["Azimpur", "Dhanmondi"],
    ["Kalabagan", "Dhanmondi"],
    ["Panthapath", "Dhanmondi"],
    ["Shahbagh", "Dhanmondi"],
    ["Farmgate", "Dhanmondi"],
    ["Zigatala", "Dhanmondi"],
    ["Jigatola", "Dhanmondi"],
    ["Hazaribagh", "Dhanmondi"],
    ["Tejgaon", "Mohakhali"],
    ["Moghbazar", "Mohakhali"],
    ["Malibagh", "Mohakhali"],
    ["Shantinagar", "Mohakhali"],
    ["Shyamoli", "Mohammadpur"],
    ["Adabor", "Mohammadpur"],
    ["Agargaon", "Mohammadpur"],
    ["Kallyanpur", "Mohammadpur"],
    ["Bosila", "Mohammadpur"],
    ["Savar", "Mirpur"],
    ["Pallabi", "Mirpur"],
    ["Kazipara", "Mirpur"],
    ["Shewrapara", "Mirpur"],
    ["Kafrul", "Mirpur"],
    ["Cantonment", "Banani"],
    ["Nikunja", "Uttara"],
    ["Khilkhet", "Uttara"],
    ["Airport", "Uttara"],
    ["Tongi", "Uttara"],
    ["Gazipur", "Uttara"],
    ["Kuril", "Bashundhara"],
    ["Vatara", "Bashundhara"],
    ["Nadda", "Bashundhara"],
];

const PRICE_LABELS: Record<ChatPriceBand, string> = {
    "under-1000": "under ৳1,000",
    "1000-2000": "between ৳1,000 and ৳2,000",
    "2000-3000": "between ৳2,000 and ৳3,000",
    "3000-plus": "over ৳3,000",
};

const SORT_LABELS: Record<ChatSort, string> = {
    recommended: "recommended",
    "price-asc": "lowest price first",
    "price-desc": "highest price first",
    rating: "top rated",
    duration: "quickest first",
};

const ALLOWED_CATEGORIES = new Set(Object.keys(CATEGORY_LABELS));
const ALLOWED_PRICES = new Set<ChatPriceBand>(["under-1000", "1000-2000", "2000-3000", "3000-plus"]);
const ALLOWED_SORTS = new Set<ChatSort>(["recommended", "price-asc", "price-desc", "rating", "duration"]);

const AUTH_PATTERN =
    /\b(log ?in|sign ?in|sign ?up|sign ?out|log ?out|register|create (an? )?account|new account|forgot( my)? password|reset( my)? password|password|otp|verification|verify (my )?email|email verification|two[- ]?factor|2fa|authenticat(e|ion)|account (is )?blocked|blocked account|demo login|demo account|demo session)\b/i;

const GENERAL_FAQ_PATTERN =
    /\b(payment|pay|stripe|card|checkout|charge|receipt|refund|cancel|cancellation|contact|support|human|agent|how (does|do|it works)|how it works)\b/i;

const GREETING_PATTERN = /^\s*(hi|hello|hey|salam|assalamu alaikum|good (morning|afternoon|evening))\b/i;
const THANKS_PATTERN = /\b(thanks|thank you|thik ache|ok thanks|great)\b/i;

/* -------------------------------------------------------------------------- */
/*                                RULE ENGINE                                 */
/* -------------------------------------------------------------------------- */

function authActionFor(message: string): ChatAction {
    const text = message.toLowerCase();
    if (/\b(blocked|suspend(ed)?|banned)\b/.test(text)) {
        return { label: "Contact support", href: "/contact" };
    }
    if (/\b(log ?out|sign ?out)\b/.test(text)) {
        return { label: "Open dashboard", href: "/dashboard" };
    }
    if (/\b(register|sign ?up|create (an? )?account|new account)\b/.test(text)) {
        return { label: "Create an account", href: "/register" };
    }
    if (/\b(forgot|forgotten|reset|change).*password\b|\bpassword.*(forgot|forgotten|reset|change)\b/.test(text)) {
        return { label: "Reset your password", href: "/forgot-password" };
    }
    if (/\b(verify|verification|otp|email verification)\b/.test(text)) {
        return { label: "Verify your email", href: "/verify-email" };
    }
    if (/\b(two[- ]?factor|2fa|authenticator)\b/.test(text)) {
        return { label: "Sign in to manage 2FA", href: "/login" };
    }
    return { label: "Go to login", href: "/login" };
}

function authReplyFor(message: string, action: ChatAction): string {
    const text = message.toLowerCase();
    if (action.href === "/contact") {
        return "If your account has been blocked, sign-in and private actions are disabled for security. Please contact support@availcore.com so the team can review your account and restore access if appropriate.";
    }
    if (action.href === "/dashboard") {
        return "You can end your session at any time with the Sign out button in your dashboard sidebar or header. On a shared device, always sign out after use.";
    }
    if (action.href === "/register") {
        return "Creating an AvailCore account is simple. Select Create an account, enter your name, email and password, then verify the 6-digit code sent to your email. New accounts start as customers; providers and admins are assigned by the AvailCore team.";
    }
    if (action.href === "/forgot-password") {
        return "You can reset your password securely from the Forgot password page. Enter your account email, verify the one-time code we send you, then choose a new password. If the email does not arrive, check your spam folder or request a new code.";
    }
    if (action.href === "/verify-email") {
        return "Please verify your email address with the 6-digit code we sent you. If the code has expired, request a new one from the verification page and enter it promptly.";
    }
    if (/\b(two[- ]?factor|2fa|authenticator)\b/.test(text)) {
        return "Two-factor authentication adds a 6-digit authenticator code after your password. Sign in with your email and password, then enter the current code from your authenticator app to finish signing in.";
    }
    if (/\b(demo|demo login|demo account)\b/.test(text)) {
        return "You can explore AvailCore instantly with the Customer, Provider or Admin demo buttons on the login page. The server signs you in securely with the seeded demo account for that role.";
    }
    return "You can sign in with your email and password on the login page, or create a new account in under a minute. If you have forgotten your password, use the Forgot password link to reset it securely.";
}

function authRule(message: string): ChatReply | null {
    if (!AUTH_PATTERN.test(message)) return null;
    const action = authActionFor(message);
    return {
        reply: authReplyFor(message, action),
        intent: "AUTH",
        action,
        source: "rules",
    };
}

function detectCategory(text: string): string | undefined {
    return CATEGORY_RULES.find((rule) => rule.pattern.test(text))?.category;
}

type AreaMatch = {
    area: string;
    requestedArea?: string;
};

function areaBoundaryMatch(lowerText: string, name: string): boolean {
    const escaped = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`).test(lowerText);
}

function detectArea(text: string): AreaMatch | undefined {
    const lower = text.toLowerCase();
    const available = [...AVAILABLE_AREAS]
        .sort((a, b) => b.length - a.length)
        .find((item) => areaBoundaryMatch(lower, item));
    if (available) return { area: available };

    const mapped = [...NEAREST_AREA_MAP]
        .sort((a, b) => b[0].length - a[0].length)
        .find(([unsupported]) => areaBoundaryMatch(lower, unsupported));
    if (mapped) {
        return { area: mapped[1], requestedArea: mapped[0] };
    }

    return undefined;
}

function detectTerm(text: string): string | undefined {
    return TERM_RULES.find(([pattern]) => pattern.test(text))?.[1];
}

function bandForBudget(amount: number): ChatPriceBand {
    if (amount < 1000) return "under-1000";
    if (amount <= 2000) return "1000-2000";
    if (amount <= 3000) return "2000-3000";
    return "3000-plus";
}

function detectPriceBand(text: string): ChatPriceBand | undefined {
    const normalized = text.toLowerCase().replace(/,/g, "");

    const range = normalized.match(/\b(\d{3,6})\s*(?:-|to|and)\s*(\d{3,6})\b/);
    if (range) {
        const low = Number(range[1]);
        const high = Number(range[2]);
        if (Number.isFinite(low) && Number.isFinite(high) && high >= low) {
            if (low < 1000 && high < 1000) return "under-1000";
            if (low >= 1000 && high <= 2000) return "1000-2000";
            if (low >= 2000 && high <= 3000) return "2000-3000";
            if (low >= 3000) return "3000-plus";
            return bandForBudget(high);
        }
    }

    const under = normalized.match(
        /\b(?:under|below|less than|max(?:imum)?|within|up ?to|upto|budget(?: of)?|<=?)\s*(?:৳|tk\.?|bdt)?\s*(\d{3,6})\b/,
    );
    if (under) {
        const amount = Number(under[1]);
        if (Number.isFinite(amount)) return bandForBudget(amount);
    }

    const suffix = normalized.match(/\b(\d{3,6})\s*(?:৳|tk\.?|bdt)?\s*(?:or less|max(?:imum)?|budget|limit)\b/);
    if (suffix) {
        const amount = Number(suffix[1]);
        if (Number.isFinite(amount)) return bandForBudget(amount);
    }

    return undefined;
}

function detectSort(text: string): ChatSort | undefined {
    if (/\b(cheap(est)?|lowest price|low price|budget|affordable|low cost|low-cost)\b/i.test(text)) {
        return "price-asc";
    }
    if (/\b(premium|luxury|high end|high-end|expensive|best quality)\b/i.test(text)) return "price-desc";
    if (/\b(top[- ]?rated|highest rated|best|reliable|trusted|good rating)\b/i.test(text)) return "rating";
    if (/\b(quick(est)?|fast(est)?|urgent|today|shortest|as soon as possible|asap)\b/i.test(text)) {
        return "duration";
    }
    return undefined;
}

function buildServiceQuery(message: string): { query: ChatQuery; requestedArea?: string } {
    const query: ChatQuery = {};
    const category = detectCategory(message);
    const areaMatch = detectArea(message);
    const price = detectPriceBand(message);
    const sort = detectSort(message);
    const term = detectTerm(message);

    if (term) query.q = term;
    if (category) query.category = category;
    if (areaMatch) query.area = areaMatch.area;
    if (price) query.price = price;
    if (sort) query.sort = sort;
    return areaMatch?.requestedArea ? { query, requestedArea: areaMatch.requestedArea } : { query };
}

function hasQueryPreferences(query: ChatQuery): boolean {
    return Boolean(query.q || query.category || query.area || query.price || query.sort);
}

function serviceHref(query: ChatQuery): string {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.category) params.set("category", query.category);
    if (query.area) params.set("area", query.area);
    if (query.price) params.set("price", query.price);
    if (query.sort && query.sort !== "recommended") params.set("sort", query.sort);
    const search = params.toString();
    return `/services${search ? `?${search}` : ""}`;
}

function describeQuery(query: ChatQuery): string {
    const parts: string[] = [];
    if (query.category) parts.push(CATEGORY_LABELS[query.category] ?? query.category);
    else if (query.q) parts.push(query.q);
    if (query.area) parts.push(`in ${query.area}`);
    if (query.price) parts.push(PRICE_LABELS[query.price]);
    if (query.sort && query.sort !== "recommended") parts.push(`sorted by ${SORT_LABELS[query.sort]}`);
    return parts.join(" ");
}

function serviceReply(query: ChatQuery, requestedArea?: string): ChatReply {
    const href = serviceHref(query);
    if (!hasQueryPreferences(query)) {
        return {
            reply: "Tell me the service type, your area or your budget and I will build a tailored search for you. Opening the full service directory now.",
            intent: "SERVICE",
            action: { label: "Browse services", href },
            query,
            source: "rules",
        };
    }
    if (requestedArea && query.area) {
        return {
            reply: `We don't have services in ${requestedArea} yet, so I've selected ${query.area} (nearest available area) for ${describeQuery(query)}. Opening matching services now.`,
            intent: "SERVICE",
            action: { label: `View services in ${query.area}`, href },
            query,
            source: "rules",
        };
    }
    return {
        reply: `I have prepared a tailored search for ${describeQuery(query)}. Opening the matching services now.`,
        intent: "SERVICE",
        action: { label: "View matching services", href },
        query,
        source: "rules",
    };
}

function generalFaqRule(message: string): ChatReply | null {
    const text = message.toLowerCase();
    if (/\b(refund|cancel|cancellation)\b/.test(text)) {
        return {
            reply: "You can cancel from your booking details. Paid bookings cancelled at least 24 hours before the visit can request a full refund, which an admin reviews and processes within 5 to 7 working days.",
            intent: "GENERAL",
            action: { label: "Read how it works", href: "/how-it-works" },
            source: "rules",
        };
    }
    if (/\b(payment|pay|stripe|card|checkout|charge|receipt)\b/.test(text)) {
        return {
            reply: "AvailCore shows prices up front in BDT. You request a slot first, and payment opens only after the provider accepts. Card payments are verified securely by Stripe before your booking is marked paid.",
            intent: "GENERAL",
            action: { label: "How it works", href: "/how-it-works" },
            source: "rules",
        };
    }
    if (/\b(contact|support|human|agent|email|phone)\b/.test(text)) {
        return {
            reply: "Our support team can help with account, booking or payment questions. Send a message from the contact page and include your booking reference if your question is about a visit.",
            intent: "GENERAL",
            action: { label: "Contact support", href: "/contact" },
            source: "rules",
        };
    }
    if (/\b(how (does|do|it works)|how it works)\b/.test(text)) {
        return {
            reply: "AvailCore works in four steps: choose a service, request a time, pay once the provider accepts, then the provider completes the visit. You can track every step from your dashboard.",
            intent: "GENERAL",
            action: { label: "See how it works", href: "/how-it-works" },
            source: "rules",
        };
    }
    return null;
}

function smallTalkRule(message: string): ChatReply | null {
    if (GREETING_PATTERN.test(message)) {
        return {
            reply: "Hello! I am the AvailCore assistant. Tell me what home service you need, your area or budget, and I will prepare a matching search. I can also help with login and registration.",
            intent: "GENERAL",
            action: { label: "Browse services", href: "/services" },
            source: "rules",
        };
    }
    if (THANKS_PATTERN.test(message)) {
        return {
            reply: "You are welcome. Ask anytime if you need help finding a home service or managing your AvailCore account.",
            intent: "GENERAL",
            source: "rules",
        };
    }
    return null;
}

function defaultGeneralReply(): ChatReply {
    return {
        reply: "I can help you find a home service by category, area or budget, or guide you through login, registration and password reset. What would you like help with?",
        intent: "GENERAL",
        action: { label: "Browse services", href: "/services" },
        source: "rules",
    };
}

/* -------------------------------------------------------------------------- */
/*                            OPTIONAL AI FALLBACK                            */
/* -------------------------------------------------------------------------- */

const AI_SYSTEM_PROMPT = [
    "You are AvailCore's concise home-services assistant for Dhaka, Bangladesh (currency BDT, symbol ৳).",
    "Return JSON only with keys: intent, reply, query.",
    'intent is "AUTH", "SERVICE" or "GENERAL".',
    "reply: professional, helpful, at most 55 words, no markdown.",
    "query is only for SERVICE: optional q, category, area, price, sort.",
    "category must be one of: cleaning, plumbing, electrical, ac, appliance, painting, carpentry, pest.",
    "price must be one of: under-1000, 1000-2000, 2000-3000, 3000-plus.",
    "sort must be one of: recommended, price-asc, price-desc, rating, duration.",
    "Never invent services, prices, bookings or account details. For AUTH, explain the relevant login/register/reset step professionally.",
].join(" ");

type AiPayload = {
    intent?: unknown;
    reply?: unknown;
    query?: unknown;
};

function sanitizeQuery(raw: unknown): ChatQuery {
    if (!raw || typeof raw !== "object") return {};
    const source = raw as Record<string, unknown>;
    const query: ChatQuery = {};

    if (typeof source.q === "string") {
        const q = source.q.trim().slice(0, 60);
        if (q) query.q = q;
    }
    if (typeof source.category === "string" && ALLOWED_CATEGORIES.has(source.category)) {
        query.category = source.category;
    }
    if (typeof source.area === "string") {
        const matched = detectArea(source.area);
        if (matched) query.area = matched.area;
    }
    if (typeof source.price === "string" && ALLOWED_PRICES.has(source.price as ChatPriceBand)) {
        query.price = source.price as ChatPriceBand;
    }
    if (typeof source.sort === "string" && ALLOWED_SORTS.has(source.sort as ChatSort)) {
        query.sort = source.sort as ChatSort;
    }
    return query;
}

function normalizeAiPayload(raw: unknown, message: string): ChatReply | null {
    if (!raw || typeof raw !== "object") return null;
    const payload = raw as AiPayload;
    const intent: ChatIntent | null =
        payload.intent === "AUTH" || payload.intent === "SERVICE" || payload.intent === "GENERAL"
            ? payload.intent
            : null;
    if (!intent) return null;

    const reply = typeof payload.reply === "string" ? payload.reply.trim().slice(0, 600) : "";
    if (!reply) return null;

    if (intent === "AUTH") {
        const action = authActionFor(message);
        return { reply, intent, action, source: "ai" };
    }

    if (intent === "SERVICE") {
        const query = sanitizeQuery(payload.query);
        const href = serviceHref(query);
        return {
            reply,
            intent,
            action: {
                label: hasQueryPreferences(query) ? "View matching services" : "Browse services",
                href,
            },
            query,
            source: "ai",
        };
    }

    return { reply, intent, source: "ai" };
}

async function askAi(message: string, history: ChatHistoryMessage[]): Promise<ChatReply | null> {
    if (!envVars.OpenRouter_API_KEY) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);

    try {
        const recentHistory = history
            .slice(-4)
            .map((item) => ({ role: item.role, content: item.content.trim().slice(0, 320) }));

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${envVars.OpenRouter_API_KEY}`,
                "Content-Type": "application/json",
                "HTTP-Referer": envVars.CLIENT_URL,
                "X-Title": "AvailCore Assistant",
            },
            body: JSON.stringify({
                model: envVars.CHAT_AI_MODEL,
                messages: [
                    { role: "system", content: AI_SYSTEM_PROMPT },
                    ...recentHistory,
                    { role: "user", content: message.trim().slice(0, 500) },
                ],
                temperature: 0.2,
                max_tokens: 180,
                response_format: { type: "json_object" },
            }),
            signal: controller.signal,
        });

        if (!response.ok) return null;

        const json = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
        };
        const content = json.choices?.[0]?.message?.content;
        if (!content) return null;

        const cleaned = content
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/, "")
            .trim();
        return normalizeAiPayload(JSON.parse(cleaned), message);
    } catch {
        // Missing key, quota, timeout or bad JSON: fall back to the deterministic rules.
        return null;
    } finally {
        clearTimeout(timer);
    }
}

/* -------------------------------------------------------------------------- */
/*                                PUBLIC API                                  */
/* -------------------------------------------------------------------------- */

export async function generateReply(message: string, history: ChatHistoryMessage[]): Promise<ChatReply> {
    const auth = authRule(message);
    if (auth) return auth;

    const { query: serviceQuery, requestedArea } = buildServiceQuery(message);
    const serviceIntent = SERVICE_PATTERN.test(message);
    const hasPrefs = hasQueryPreferences(serviceQuery);

    // Any detected service preference (area, price, category, term, sort) builds a /services query without burning AI tokens.
    if (hasPrefs && (serviceIntent || !GENERAL_FAQ_PATTERN.test(message))) {
        return serviceReply(serviceQuery, requestedArea);
    }

    const faq = generalFaqRule(message);
    if (faq) return faq;

    if (serviceIntent) return serviceReply(serviceQuery, requestedArea);

    const smallTalk = smallTalkRule(message);
    if (smallTalk) return smallTalk;

    const ai = await askAi(message, history);
    if (ai) return ai;

    return defaultGeneralReply();
}

export async function sendMessage(input: {
    message: string;
    history: ChatHistoryMessage[];
    user?: AuthUser | undefined;
    guest: GuestState;
}): Promise<ChatMessageResult> {
    const authenticated = Boolean(input.user);

    if (!authenticated && input.guest.used >= GUEST_CHAT_LIMIT) {
        throw new AppError(
            status.TOO_MANY_REQUESTS,
            "You have used all 3 free guest messages. Log in or create a free account to keep chatting.",
        );
    }

    const reply = await generateReply(input.message, input.history);
    const nextUsed = authenticated
        ? input.guest.used
        : Math.min(GUEST_CHAT_LIMIT, input.guest.used + 1);

    return {
        ...reply,
        guest: authenticated ? null : guestUsage(nextUsed),
    };
}

export function getChatStatus(user: AuthUser | undefined, guestUsed: number): ChatStatus {
    return {
        authenticated: Boolean(user),
        guest: user ? null : guestUsage(guestUsed),
        aiEnabled: Boolean(envVars.OpenRouter_API_KEY),
    };
}

export const chatService = {
    readGuestState,
    writeGuestCookie,
    sendMessage,
    getChatStatus,
};
