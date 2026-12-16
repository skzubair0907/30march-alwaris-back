import { jest, describe, it, expect, beforeEach } from "@jest/globals";

let latestJobNo;
let saveBooking;

class MockBookingModel {
  constructor(data) {
    this.data = data;
  }

  save() {
    return saveBooking(this.data);
  }

  static findOne() {
    return {
      sort: () => ({
        select: () => ({
          lean: async () =>
            latestJobNo == null ? null : { jobNo: latestJobNo },
        }),
      }),
    };
  }
}

jest.unstable_mockModule("./booking.model.js", () => ({
  BookingModel: MockBookingModel,
}));
jest.unstable_mockModule("../common/shared-crud/counter.model.js", () => ({
  CounterModel: {},
}));

const { bookingRepository } = await import("./booking.repository.js");

describe("booking.repository job number allocation", () => {
  beforeEach(() => {
    latestJobNo = 27;
    saveBooking = async (data) => {
      latestJobNo = data.jobNo;
      return data;
    };
  });

  it("keeps the preview unchanged until a booking is saved", async () => {
    await expect(bookingRepository.getNextJobNo()).resolves.toBe(28);
    await expect(bookingRepository.getNextJobNo()).resolves.toBe(28);

    await bookingRepository.createWithAutoJobNo({ shipper: "Test" });

    await expect(bookingRepository.getNextJobNo()).resolves.toBe(29);
  });

  it("does not advance the booking number when saving fails", async () => {
    saveBooking = async () => {
      throw new Error("Validation failed");
    };

    await expect(
      bookingRepository.createWithAutoJobNo({ shipper: "Test" }),
    ).rejects.toThrow("Validation failed");
    await expect(bookingRepository.getNextJobNo()).resolves.toBe(28);
  });
});
