import { z } from "zod";

export const chatMessageSchema = z.object({
    body: z.object({
        message: z
            .string({ error: "Type a message to chat." })
            .trim()
            .min(1, "Type a message to chat.")
            .max(500, "Keep messages under 500 characters."),
        history: z
            .array(
                z.object({
                    role: z.enum(["user", "assistant"]),
                    content: z.string().trim().min(1).max(600),
                }),
            )
            .max(6, "Keep up to 6 recent messages.")
            .optional()
            .default([]),
    }),
});
