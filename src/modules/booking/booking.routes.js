import express from "express";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { authenticate } from "../../middlewares/auth.js";
import { authorizeRoles } from "../../middlewares/role.middleware.js";
import { bookingController } from "./booking.controller.js";
import {
  bookingCreateSchema,
  bookingUpdateSchema,
  bookingGetSchema,
  bookingDeleteSchema,
  bookingListSchema,
  bookingNextJobNoSchema,
  bookingNextReferenceSchema,
  bookingSendMailSchema,
} from "./booking.validation.js";

const router = express.Router();

router.use(authenticate, authorizeRoles("Admin", "Operator"));

router.get("/", validateRequest(bookingListSchema), bookingController.list);
router.get(
  "/next-job-no",
  validateRequest(bookingNextJobNoSchema),
  bookingController.nextJobNo,
);
router.get(
  "/next-reference",
  validateRequest(bookingNextReferenceSchema),
  bookingController.nextReference,
);
router.get(
  "/next-do-no",
  validateRequest(bookingNextReferenceSchema),
  bookingController.nextDoNo,
);
router.post(
  "/",
  validateRequest(bookingCreateSchema),
  bookingController.create,
);
router.post(
  "/:id/send-mail",
  validateRequest(bookingSendMailSchema),
  bookingController.sendMail,
);
router.get("/:id", validateRequest(bookingGetSchema), bookingController.get);
router.patch(
  "/:id",
  validateRequest(bookingUpdateSchema),
  bookingController.update,
);
router.delete(
  "/:id",
  validateRequest(bookingDeleteSchema),
  bookingController.remove,
);

export default router;
