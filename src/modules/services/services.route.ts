import { Router } from "express";
import { AppRole } from "../../../generated/prisma/enums";

import { checkAuth, denyReadOnly } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { servicesController } from "./services.controller";
import {
    createServiceSchema,
    featuredQuerySchema,
    serviceIdParamSchema,
    serviceListQuerySchema,
    updateServiceRequestSchema,
} from "./services.validation";

const router = Router();

// Public catalogue
router.get("/featured", validateRequest(featuredQuerySchema), servicesController.featured);
router.get("/", validateRequest(serviceListQuerySchema), servicesController.list);

// Provider workspace
router.get("/mine", checkAuth(AppRole.PROVIDER), servicesController.mine);
router.post(
    "/",
    checkAuth(AppRole.PROVIDER),
    denyReadOnly,
    validateRequest(createServiceSchema),
    servicesController.create,
);

router.get("/:id", validateRequest(serviceIdParamSchema), servicesController.get);
router.patch(
    "/:id",
    checkAuth(AppRole.PROVIDER),
    denyReadOnly,
    validateRequest(updateServiceRequestSchema),
    servicesController.update,
);
router.delete(
    "/:id",
    checkAuth(AppRole.PROVIDER),
    denyReadOnly,
    validateRequest(serviceIdParamSchema),
    servicesController.remove,
);

export const servicesRouter = router;
