import express from "express";
import { validateRequest } from "../../../middlewares/validateRequest.js";
import { authenticate } from "../../../middlewares/auth.js";
import { authorizeRoles } from "../../../middlewares/role.middleware.js";
import { employeeController } from "./employee.controller.js";
import {
  employeeCreateSchema,
  employeeUpdateSchema,
  employeeGetSchema,
  employeeDeleteSchema,
  employeeListSchema,
} from "./employee.validation.js";

const router = express.Router();

router.use(authenticate, authorizeRoles("Admin", "Operator"));

router.get("/", validateRequest(employeeListSchema), employeeController.list);
router.post(
  "/",
  authorizeRoles("Admin"),
  validateRequest(employeeCreateSchema),
  employeeController.create,
);
router.get("/:id", validateRequest(employeeGetSchema), employeeController.get);
router.patch(
  "/:id",
  authorizeRoles("Admin"),
  validateRequest(employeeUpdateSchema),
  employeeController.update,
);
router.delete(
  "/:id",
  authorizeRoles("Admin"),
  validateRequest(employeeDeleteSchema),
  employeeController.remove,
);

export default router;
