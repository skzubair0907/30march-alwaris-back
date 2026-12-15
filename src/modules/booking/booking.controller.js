import { bookingService } from "./booking.service.js";
import { toBookingDto } from "./booking.dto.js";
import { createResourceController } from "../common/shared-crud/createResourceController.js";
import { sendSuccess } from "../../utils/response.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const bookingCrudController = createResourceController({
  service: bookingService,
  toDto: toBookingDto,
});

const bookingController = {
  ...bookingCrudController,
  create: asyncHandler(async (req, res) => {
    const created = await bookingService.create(req.validated.body);
    let emailDelivery;
    try {
      emailDelivery = await bookingService.sendBookingMail(String(created._id), {
        automatic: true,
      });
    } catch (error) {
      console.error("Automatic booking email failed", {
        bookingId: String(created._id),
        message: error.message,
      });
      emailDelivery = {
        status: "failed",
        reason: error.message || "The email provider rejected the message",
      };
    }
    sendSuccess(res, {
      statusCode: 201,
      data: { ...toBookingDto(created), emailDelivery },
    });
  }),
  sendMail: asyncHandler(async (req, res) => {
    const emailDelivery = await bookingService.sendBookingMail(
      req.validated.params.id,
    );
    sendSuccess(res, { data: emailDelivery });
  }),
  nextJobNo: asyncHandler(async (_req, res) => {
    const jobNo = await bookingService.getNextJobNo();
    sendSuccess(res, { data: { jobNo } });
  }),
  nextReference: asyncHandler(async (_req, res) => {
    const generatedReference = await bookingService.getNextReference();
    sendSuccess(res, { data: { generatedReference } });
  }),
  nextDoNo: asyncHandler(async (_req, res) => {
    const doNo = await bookingService.getNextDoNo();
    sendSuccess(res, { data: { doNo } });
  }),
};

export { bookingController };
