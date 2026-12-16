import { describe, expect, it } from "@jest/globals";
import { bookingListSchema } from "./booking.validation.js";

describe("booking list query validation", () => {
  it("accepts empty date filters from the Search DO form", () => {
    const result = bookingListSchema.safeParse({
      body: {},
      params: {},
      query: {
        fromDate: "",
        toDate: "",
        criteria: "all",
        condition: "contains",
        value: "",
      },
    });

    expect(result.success).toBe(true);
  });

  it("accepts valid date filters", () => {
    const result = bookingListSchema.safeParse({
      body: {},
      params: {},
      query: {
        fromDate: "2026-12-01",
        toDate: "2026-12-31",
      },
    });

    expect(result.success).toBe(true);
  });
});
