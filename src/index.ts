import { Router } from "express";

import { adminRouter } from "./modules/admin/admin.route";
import { authRouter } from "./modules/auth/auth.route";
import { bookingsRouter } from "./modules/bookings/bookings.route";
import { categoriesRouter } from "./modules/categories/categories.route";
import { chatRouter } from "./modules/chat/chat.route";
import { paymentsRouter } from "./modules/payments/payments.route";
import { servicesRouter } from "./modules/services/services.route";
import { uploadsRouter } from "./modules/uploads/uploads.route";
import { usersRouter } from "./modules/users/users.route";

const router = Router();

router.get("/health", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "AvailCore API is healthy",
        data: { status: "ok", timestamp: new Date().toISOString() },
    });
});

router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/categories", categoriesRouter);
router.use("/services", servicesRouter);
router.use("/bookings", bookingsRouter);
router.use("/payments", paymentsRouter);
router.use("/uploads", uploadsRouter);
router.use("/chat", chatRouter);
router.use("/admin", adminRouter);

export const indexRouter = router;
