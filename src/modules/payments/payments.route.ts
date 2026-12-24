import { Router } from "express";
import { AppRole } from "../../../generated/prisma/enums";

import { checkAuth, denyReadOnly } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { paymentsController } from "./payments.controller";
import {
    checkoutSchema,
    confirmIntentSchema,
    createIntentSchema,
    paymentIdParamSchema,
    paymentListQuerySchema,
    webhookSchema,
} from "./payments.validation";

const router = Router();

// Simulated Stripe webhook: verified by HMAC signature, never trusts client-side status.
router.post("/webhook", validateRequest(webhookSchema), paymentsController.webhook);

router.use(checkAuth());

router.post(
    "/checkout",
    checkAuth(AppRole.CUSTOMER),
    denyReadOnly,
    validateRequest(checkoutSchema),
    paymentsController.checkout,
);
// Stripe PaymentIntents: create the intent here, then verify it server-side after the client confirms.
router.post(
    "/create-intent",
    checkAuth(AppRole.CUSTOMER),
    denyReadOnly,
    validateRequest(createIntentSchema),
    paymentsController.createIntent,
);
router.post(
    "/confirm-intent",
    checkAuth(AppRole.CUSTOMER),
    denyReadOnly,
    validateRequest(confirmIntentSchema),
    paymentsController.confirmIntent,
);
router.get("/stats", paymentsController.stats);
router.get("/", validateRequest(paymentListQuerySchema), paymentsController.list);
router.get("/:id", validateRequest(paymentIdParamSchema), paymentsController.get);

export const paymentsRouter = router;
