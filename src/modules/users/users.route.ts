import { Router } from "express";

import { checkAuth, denyReadOnly } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { usersController } from "./users.controller";
import { changePasswordSchema, totpCodeSchema, updateProfileSchema } from "./users.validation";

const router = Router();

router.use(checkAuth());

router.get("/me", usersController.getMe);
router.patch("/me", denyReadOnly, validateRequest(updateProfileSchema), usersController.updateMe);
router.patch(
    "/me/password",
    denyReadOnly,
    validateRequest(changePasswordSchema),
    usersController.changePassword,
);
router.post("/me/2fa/setup", denyReadOnly, usersController.beginTotpSetup);
router.post("/me/2fa/confirm", denyReadOnly, validateRequest(totpCodeSchema), usersController.confirmTotpSetup);
router.post("/me/2fa/disable", denyReadOnly, validateRequest(totpCodeSchema), usersController.disableTotp);

export const usersRouter = router;
