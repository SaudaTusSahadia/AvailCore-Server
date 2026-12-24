import { Router } from "express";

import { validateRequest } from "../../middleware/validateRequest";
import { categoriesController } from "./categories.controller";
import { categoryIdParamSchema } from "./categories.validation";

const router = Router();

router.get("/", categoriesController.list);
router.get("/:idOrSlug", validateRequest(categoryIdParamSchema), categoriesController.get);

export const categoriesRouter = router;
