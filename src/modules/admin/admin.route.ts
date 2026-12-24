import { Router } from "express";
import { AppRole } from "../../../generated/prisma/enums";

import { checkAuth, denyReadOnly } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { adminController } from "./admin.controller";
import {
    adminBookingsQuerySchema,
    adminPaymentIdParamSchema,
    adminPaymentsQuerySchema,
    adminServicesQuerySchema,
    adminUsersQuerySchema,
    setServiceStatusSchema,
    setUserBlockedSchema,
    updateUserRoleSchema,
} from "./admin.validation";

const router = Router();

// Every admin route requires an ADMIN session. Read-only demo admins can read,
// but `denyReadOnly` rejects every mutation with 403.
router.use(checkAuth(AppRole.ADMIN));

router.get("/overview", adminController.overview);

router.get("/users", validateRequest(adminUsersQuerySchema), adminController.listUsers);
router.patch(
    "/users/:id/role",
    denyReadOnly,
    validateRequest(updateUserRoleSchema),
    adminController.updateUserRole,
);
router.patch(
    "/users/:id/block",
    denyReadOnly,
    validateRequest(setUserBlockedSchema),
    adminController.setUserBlocked,
);

router.get("/services", validateRequest(adminServicesQuerySchema), adminController.listServices);
router.patch(
    "/services/:id/status",
    denyReadOnly,
    validateRequest(setServiceStatusSchema),
    adminController.setServiceStatus,
);

router.get("/bookings", validateRequest(adminBookingsQuerySchema), adminController.listBookings);

router.get("/payments", validateRequest(adminPaymentsQuerySchema), adminController.listPayments);
router.post(
    "/payments/:id/refund-done",
    denyReadOnly,
    validateRequest(adminPaymentIdParamSchema),
    adminController.markRefundDone,
);

export const adminRouter = router;
