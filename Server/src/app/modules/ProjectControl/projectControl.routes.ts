import express from "express";
import { z } from "zod";
import auth from "../../../middlewares/auth";
import validateRequest from "../../../middlewares/validateRequest";
import { idParams } from "../shared/shared.validation";
import { ProjectControlControllers } from "./projectControl.controller";
import { ProjectControlValidations } from "./projectControl.validation";

// Admin only. The public status endpoint lives in public.routes.ts
const router = express.Router();
const withId = validateRequest(z.object({ params: idParams }));

router.use(auth());

router.get("/", ProjectControlControllers.getProjectControls);
router.post(
  "/",
  validateRequest(ProjectControlValidations.createProjectControlSchema),
  ProjectControlControllers.createProjectControl,
);
router.get("/:id", withId, ProjectControlControllers.getSingleProjectControl);
router.patch(
  "/:id",
  validateRequest(ProjectControlValidations.updateProjectControlSchema),
  ProjectControlControllers.updateProjectControl,
);
router.delete("/:id", withId, ProjectControlControllers.deleteProjectControl);

export const ProjectControlRoutes = router;
