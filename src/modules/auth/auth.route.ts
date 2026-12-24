import { Router } from "express";

import { checkAuth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { authController } from "./auth.controller";
import {
    demoLoginSchema,
    forgotPasswordSchema,
    loginSchema,
    registerSchema,
    resendOtpSchema,
    resetPasswordSchema,
    verifyEmailSchema,
    verifyResetOtpSchema,
    verifyTotpSchema,
} from "./auth.validation";

const router = Router();

router.post("/register", validateRequest(registerSchema), authController.register);
router.post("/verify-email", validateRequest(verifyEmailSchema), authController.verifyEmail);
router.post("/resend-otp", validateRequest(resendOtpSchema), authController.resendOtp);
router.post("/login", validateRequest(loginSchema), authController.login);
router.post("/demo-login", validateRequest(demoLoginSchema), authController.demoLogin);
router.post("/google-demo", authController.googleDemo);
router.post("/verify-totp", validateRequest(verifyTotpSchema), authController.verifyTotp);
router.post("/forgot-password", validateRequest(forgotPasswordSchema), authController.forgotPassword);
router.post("/verify-reset-otp", validateRequest(verifyResetOtpSchema), authController.verifyResetOtp);
router.post("/reset-password", validateRequest(resetPasswordSchema), authController.resetPassword);
router.post("/logout", authController.logout);
router.get("/me", checkAuth(), authController.me);

export const authRouter = router;
