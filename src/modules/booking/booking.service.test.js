import { jest, describe, it, expect, beforeEach } from "@jest/globals";

// 1. First, define the mock for the repository
const mockRepository = {
  createWithAutoJobNo: jest.fn(),
  updateById: jest.fn(),
  findMany: jest.fn(),
  findById: jest.fn(),
  softDeleteById: jest.fn(),
  reserveNextJobNo: jest.fn(),
  getNextGeneratedReference: jest.fn(),
  getNextGeneratedDoNo: jest.fn(),
};
const mockBookingFindById = jest.fn();
const mockCustomerFindById = jest.fn();
const mockSendEmail = jest.fn();
const mockIsEmailConfigured = jest.fn();

// 2. Mock the import before importing the service
jest.unstable_mockModule("./booking.repository.js", () => ({
  bookingRepository: mockRepository,
}));
jest.unstable_mockModule("./booking.model.js", () => ({
  BookingModel: { findById: mockBookingFindById },
}));
jest.unstable_mockModule("../masters/customer/customer.model.js", () => ({
  CustomerModel: { findById: mockCustomerFindById },
}));
jest.unstable_mockModule("../../utils/email.service.js", () => ({
  sendEmail: mockSendEmail,
  isEmailConfigured: mockIsEmailConfigured,
}));

// 3. Dynamically import the service under test
const { bookingService } = await import("./booking.service.js");

describe("booking.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsEmailConfigured.mockReturnValue(true);
  });

  it("gets a unique DO number from the booking counter", async () => {
    mockRepository.getNextGeneratedDoNo.mockResolvedValue("DO-000042");
    await expect(bookingService.getNextDoNo()).resolves.toBe("DO-000042");
    expect(mockRepository.getNextGeneratedDoNo).toHaveBeenCalledTimes(1);
  });

  it("reserves the next booking number when a new booking is started", async () => {
    mockRepository.reserveNextJobNo.mockResolvedValue(262714);
    await expect(bookingService.getNextJobNo()).resolves.toBe(262714);
    expect(mockRepository.reserveNextJobNo).toHaveBeenCalledTimes(1);
  });

  it("emails both saved booking party addresses when Mail is enabled", async () => {
    mockBookingFindById.mockReturnValue({
      lean: async () => ({
        _id: "booking-1",
        jobNo: 262715,
        jobDate: "2026-12-12T00:00:00.000Z",
        bookingParty: "customer-1",
        srrMailBody: "Booking has been confirmed",
      }),
    });
    mockCustomerFindById.mockReturnValue({
      lean: async () => ({
        customerName: "Example Shipper",
        contactPerson: "Sam",
        mail: true,
        emailId: "FIRST@example.com",
        emailId2: "second@example.com",
      }),
    });

    await expect(bookingService.sendBookingMail("booking-1")).resolves.toEqual({
      status: "sent",
      recipientCount: 2,
    });
    expect(mockSendEmail).toHaveBeenCalledWith({
      to: ["first@example.com", "second@example.com"],
      subject: "Booking Confirmation - 262715",
      text: "Booking has been confirmed",
    });
  });

  it("returns the email provider rejection as a gateway error", async () => {
    mockBookingFindById.mockReturnValue({
      lean: async () => ({
        _id: "booking-1",
        jobNo: 262715,
        bookingParty: "customer-1",
      }),
    });
    mockCustomerFindById.mockReturnValue({
      lean: async () => ({
        customerName: "Example Shipper",
        mail: true,
        emailId: "person@example.com",
      }),
    });
    mockSendEmail.mockRejectedValue(new Error("Key not found"));

    await expect(bookingService.sendBookingMail("booking-1")).rejects.toMatchObject({
      statusCode: 502,
      code: "EMAIL_PROVIDER_REJECTED",
      message: "Email provider rejected the message: Key not found",
    });
  });

  it("skips automatic email when the booking party Mail flag is off", async () => {
    mockBookingFindById.mockReturnValue({
      lean: async () => ({ _id: "booking-1", bookingParty: "customer-1" }),
    });
    mockCustomerFindById.mockReturnValue({
      lean: async () => ({ mail: false, emailId: "person@example.com" }),
    });

    await expect(
      bookingService.sendBookingMail("booking-1", { automatic: true }),
    ).resolves.toMatchObject({ status: "skipped" });
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  describe("Financial Calculations on Create", () => {
    it("should calculate amounts and totals accurately for create payload", async () => {
      mockRepository.createWithAutoJobNo.mockResolvedValue({ id: 1 });

      const payload = {
        shipper: "Test Shipper",
        incomeDetails: [
          { qty: 2, rate: 100.5, exRate: 3.67 }, // Amount = 737.67
          { qty: 1, rate: 50, exRate: 1 }, // Amount = 50.00
        ],
        expenseDetails: [
          { qty: 1, rate: 200, exRate: 3.67 }, // Amount = 734.00
        ],
      };

      await bookingService.create(payload);

      expect(mockRepository.createWithAutoJobNo).toHaveBeenCalledTimes(1);

      const modifiedPayload =
        mockRepository.createWithAutoJobNo.mock.calls[0][0];

      // Row-level checks
      expect(modifiedPayload.incomeDetails[0].amount).toBe(737.67);
      expect(modifiedPayload.incomeDetails[1].amount).toBe(50);
      expect(modifiedPayload.expenseDetails[0].amount).toBe(734);

      // Aggregated totals
      expect(modifiedPayload.incomeTotalInAed).toBe(787.67);
      expect(modifiedPayload.expenseTotalInAed).toBe(734);
      expect(modifiedPayload.netAmountInAed).toBe(53.67); // 787.67 - 734
    });

    it("should handle missing income or expense arrays defaulting to zero", async () => {
      mockRepository.createWithAutoJobNo.mockResolvedValue({ id: 2 });

      await bookingService.create({ shipper: "No Finance" });

      const modifiedPayload =
        mockRepository.createWithAutoJobNo.mock.calls[0][0];

      expect(modifiedPayload.incomeTotalInAed).toBe(0);
      expect(modifiedPayload.expenseTotalInAed).toBe(0);
      expect(modifiedPayload.netAmountInAed).toBe(0);
    });
  });

  describe("Financial Calculations on Update", () => {
    it("should use stored incomeTotalInAed when only expenseDetails are patched", async () => {
      // Existing doc has income = 5000, expense = 2000, net = 3000
      mockRepository.findById.mockResolvedValue({
        incomeTotalInAed: 5000,
        expenseTotalInAed: 2000,
      });
      mockRepository.updateById.mockResolvedValue({ id: "1" });

      const patch = {
        expenseDetails: [
          { qty: 1, rate: 100, exRate: 1 }, // Amount = 100
          { qty: 1, rate: 300, exRate: 3.67 }, // Amount = 1101
        ],
      };

      await bookingService.update("1", patch);

      const modifiedPatch = mockRepository.updateById.mock.calls[0][1];

      // Row-level recalculation
      expect(modifiedPatch.expenseDetails[0].amount).toBe(100);
      expect(modifiedPatch.expenseDetails[1].amount).toBe(1101);

      // Expense total updated from the patch
      expect(modifiedPatch.expenseTotalInAed).toBe(1201);

      // Net = stored income (5000) - new expense (1201), NOT 0 - 1201
      expect(modifiedPatch.netAmountInAed).toBe(3799);
    });

    it("should use stored expenseTotalInAed when only incomeDetails are patched", async () => {
      // Existing doc has income = 1000, expense = 800, net = 200
      mockRepository.findById.mockResolvedValue({
        incomeTotalInAed: 1000,
        expenseTotalInAed: 800,
      });
      mockRepository.updateById.mockResolvedValue({ id: "1" });

      const patch = {
        incomeDetails: [
          { qty: 2, rate: 500, exRate: 1 }, // Amount = 2 * 500 * 1 = 1000
        ],
      };

      await bookingService.update("1", patch);

      const modifiedPatch = mockRepository.updateById.mock.calls[0][1];

      // Income total updated from the patch
      expect(modifiedPatch.incomeTotalInAed).toBe(1000);

      // Net = new income (1000) - stored expense (800), NOT 1000 - 0
      expect(modifiedPatch.netAmountInAed).toBe(200);
    });

    it("should recalculate net correctly when both sides are patched", async () => {
      mockRepository.updateById.mockResolvedValue({ id: "1" });

      const patch = {
        incomeDetails: [{ qty: 1, rate: 300, exRate: 1 }], // 300
        expenseDetails: [{ qty: 1, rate: 100, exRate: 1 }], // 100
      };

      await bookingService.update("1", patch);

      const modifiedPatch = mockRepository.updateById.mock.calls[0][1];

      expect(modifiedPatch.incomeTotalInAed).toBe(300);
      expect(modifiedPatch.expenseTotalInAed).toBe(100);
      expect(modifiedPatch.netAmountInAed).toBe(200);

      // findById should NOT be called when both totals are present in the patch
      expect(mockRepository.findById).not.toHaveBeenCalled();
    });
  });
});
