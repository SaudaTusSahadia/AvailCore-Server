import { Router } from "express";
import { AppRole } from "../../../generated/prisma/enums";

import { checkAuth, denyReadOnly } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { bookingsController } from "./bookings.controller";
import {
    bookingIdParamSchema,
    bookingListQuerySchema,
    createBookingSchema,
    rejectBookingSchema,
} from "./bookings.validation";

const router = Router();

router.use(checkAuth());

router.get("/stats", bookingsController.stats);
router.get("/", validateRequest(bookingListQuerySchema), bookingsController.list);
router.post(
    "/",
    checkAuth(AppRole.CUSTOMER),
    denyReadOnly,
    validateRequest(createBookingSchema),
    bookingsController.create,
);

router.get("/:id", validateRequest(bookingIdParamSchema), bookingsController.get);
router.post(
    "/:id/accept",
    checkAuth(AppRole.PROVIDER),
    denyReadOnly,
    validateRequest(bookingIdParamSchema),
    bookingsController.accept,
);
router.post(
    "/:id/reject",
    checkAuth(AppRole.PROVIDER),
    denyReadOnly,
    validateRequest(rejectBookingSchema),
    bookingsController.reject,
);
router.post(
    "/:id/complete",
    checkAuth(AppRole.PROVIDER),
    denyReadOnly,
    validateRequest(bookingIdParamSchema),
    bookingsController.complete,
);
router.post(
    "/:id/cancel",
    checkAuth(AppRole.CUSTOMER),
    denyReadOnly,
    validateRequest(bookingIdParamSchema),
    bookingsController.cancel,
);

export const bookingsRouter = router;
