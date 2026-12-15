import { createResourceService } from "../common/shared-crud/createResourceService.js";
import { bookingRepository } from "./booking.repository.js";
import { BookingModel } from "./booking.model.js";
import { CustomerModel } from "../masters/customer/customer.model.js";
import { AppError } from "../../utils/AppError.js";
import { isEmailConfigured, sendEmail } from "../../utils/email.service.js";

function normalizeAmountRow(row = {}) {
  const qty = Number(row.qty || 0);
  const rate = Number(row.rate || 0);
  const exRate = Number(row.exRate || 0);
  const amount = Number((qty * rate * exRate).toFixed(2));

  const normalizedRow = { ...row };

  if (row.incomeBillingPartyId) {
    normalizedRow.incomeBillingParty = row.incomeBillingPartyId;
    delete normalizedRow.incomeBillingPartyId;
  }

  if (row.vendorId) {
    normalizedRow.vendor = row.vendorId;
    delete normalizedRow.vendorId;
  }

  if (row.chargeDescriptionId) {
    normalizedRow.chargeDescription = row.chargeDescriptionId;
    delete normalizedRow.chargeDescriptionId;
  }

  return {
    ...normalizedRow,
    qty,
    rate,
    exRate,
    amount,
  };
}

function normalizeAmountRows(items = []) {
  return items.map((row) => normalizeAmountRow(row));
}

function calculateTotalInAed(items = []) {
  return Number(
    items.reduce((sum, row) => sum + Number(row?.amount || 0), 0).toFixed(2),
  );
}

const bookingCrudService = createResourceService({
  repository: bookingRepository,
  notFoundMessage: "Booking record not found",
  createMethod: "createWithAutoJobNo",
  mapCreatePayload: (payload) => {
    const incomeDetails = normalizeAmountRows(payload.incomeDetails || []);
    const expenseDetails = normalizeAmountRows(payload.expenseDetails || []);

    return {
      ...payload,
      incomeDetails,
      expenseDetails,
      incomeTotalInAed: calculateTotalInAed(incomeDetails),
      expenseTotalInAed: calculateTotalInAed(expenseDetails),
      netAmountInAed: Number(
        (
          calculateTotalInAed(incomeDetails) -
          calculateTotalInAed(expenseDetails)
        ).toFixed(2),
      ),
    };
  },
  mapUpdatePatch: async (patch, id) => {
    const nextPatch = { ...patch };
    let existingBooking;

    if (Array.isArray(nextPatch.incomeDetails)) {
      nextPatch.incomeDetails = normalizeAmountRows(nextPatch.incomeDetails);
      nextPatch.incomeTotalInAed = calculateTotalInAed(nextPatch.incomeDetails);
    }

    if (Array.isArray(nextPatch.expenseDetails)) {
      nextPatch.expenseDetails = normalizeAmountRows(nextPatch.expenseDetails);
      nextPatch.expenseTotalInAed = calculateTotalInAed(
        nextPatch.expenseDetails,
      );
    }

    if (
      typeof nextPatch.incomeTotalInAed === "number" ||
      typeof nextPatch.expenseTotalInAed === "number"
    ) {
      if (
        typeof nextPatch.incomeTotalInAed !== "number" ||
        typeof nextPatch.expenseTotalInAed !== "number"
      ) {
        existingBooking = await bookingRepository.findById(id);
      }

      const incomeTotal =
        typeof nextPatch.incomeTotalInAed === "number"
          ? nextPatch.incomeTotalInAed
          : (existingBooking?.incomeTotalInAed ?? 0);
      const expenseTotal =
        typeof nextPatch.expenseTotalInAed === "number"
          ? nextPatch.expenseTotalInAed
          : (existingBooking?.expenseTotalInAed ?? 0);
      nextPatch.netAmountInAed = Number(
        (incomeTotal - expenseTotal).toFixed(2),
      );
    }

    return nextPatch;
  },
});

const bookingService = {
  ...bookingCrudService,
  async sendBookingMail(id, { automatic = false } = {}) {
    const booking = await BookingModel.findById(id).lean();
    if (!booking || booking.isDeleted) {
      throw new AppError("Booking record not found", 404);
    }
    if (!booking.bookingParty) {
      if (automatic) return { status: "skipped", reason: "No booking party selected" };
      throw new AppError("Select a booking party before sending email", 400);
    }

    const customer = await CustomerModel.findById(booking.bookingParty).lean();
    if (!customer || customer.isDeleted) {
      if (automatic) return { status: "skipped", reason: "Booking party was not found" };
      throw new AppError("Booking party was not found", 404);
    }

    const isMailEnabled = customer.mail === true || customer.mail === "Y";
    if (!isMailEnabled) {
      if (automatic) return { status: "skipped", reason: "Mail is not enabled for this booking party" };
      throw new AppError("Enable Mail on the booking party to send booking emails", 400);
    }

    const recipients = [...new Set([
      customer.emailId,
      customer.emailId2,
      ...(customer.additionalEmailIds || []),
    ].map((email) => String(email || "").trim().toLowerCase()).filter(Boolean))];
    if (!recipients.length) {
      if (automatic) return { status: "skipped", reason: "No recipient email address is saved" };
      throw new AppError("No recipient email address is saved for the booking party", 400);
    }

    if (!isEmailConfigured()) {
      if (automatic) return { status: "not_configured", reason: "Email provider settings are missing" };
      throw new AppError("Email sending is not configured. Set the email provider environment variables first.", 503);
    }

    const partyName = customer.customerName || "Booking Party";
    const body = booking.srrMailBody?.trim() || [
      `Dear ${customer.contactPerson || partyName},`,
      "",
      "A booking has been created with the following details:",
      `Booking No.: ${booking.jobNo}`,
      `Booking Date: ${booking.jobDate ? new Date(booking.jobDate).toLocaleDateString("en-GB") : ""}`,
      `Booking Party: ${partyName}`,
      `Shipper: ${booking.shipper || ""}`,
      `Consignee: ${booking.consignee || ""}`,
      `Status: ${booking.status || "Pending"}`,
      "",
      "Regards,",
      "Sky Bliss Shipping",
    ].join("\n");

    try {
      await sendEmail({
        to: recipients,
        subject: `Booking Confirmation - ${booking.jobNo}`,
        text: body,
      });
    } catch (error) {
      const providerMessage =
        error instanceof Error ? error.message : "Unknown email provider error";
      throw new AppError(
        `Email provider rejected the message: ${providerMessage}`,
        502,
        { code: "EMAIL_PROVIDER_REJECTED" },
      );
    }
    return { status: "sent", recipientCount: recipients.length };
  },
  getNextJobNo() {
    return bookingRepository.reserveNextJobNo();
  },
  getNextReference() {
    return bookingRepository.getNextGeneratedReference();
  },
  getNextDoNo() {
    return bookingRepository.getNextGeneratedDoNo();
  },
};

export { bookingService };
