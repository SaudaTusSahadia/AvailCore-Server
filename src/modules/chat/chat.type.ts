export type ChatIntent = "AUTH" | "SERVICE" | "GENERAL";

export type ChatAction = {
    label: string;
    href: string;
};

export type ChatPriceBand = "under-1000" | "1000-2000" | "2000-3000" | "3000-plus";

export type ChatSort = "recommended" | "price-asc" | "price-desc" | "rating" | "duration";

export type ChatQuery = {
    q?: string;
    category?: string;
    area?: string;
    price?: ChatPriceBand;
    sort?: ChatSort;
};

export type ChatHistoryMessage = {
    role: "user" | "assistant";
    content: string;
};

export type ChatReply = {
    reply: string;
    intent: ChatIntent;
    action?: ChatAction;
    query?: ChatQuery;
    source: "rules" | "ai";
};

export type GuestUsage = {
    used: number;
    limit: number;
    remaining: number;
};

export type ChatMessageResult = ChatReply & {
    guest: GuestUsage | null;
};

export type ChatStatus = {
    authenticated: boolean;
    guest: GuestUsage | null;
    aiEnabled: boolean;
};

export type ChatMessageBody = {
    message: string;
    history: ChatHistoryMessage[];
};
