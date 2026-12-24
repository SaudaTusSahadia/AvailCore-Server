import { Router } from "express";

import { optionalAuth } from "../../middleware/optionalAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { chatController } from "./chat.controller";
import { chatMessageSchema } from "./chat.validation";

const router = Router();

// Public assistant: guests get 3 messages, signed-in users are unlimited.
router.get("/status", optionalAuth, chatController.status);
router.post("/message", optionalAuth, validateRequest(chatMessageSchema), chatController.message);

export const chatRouter = router;
