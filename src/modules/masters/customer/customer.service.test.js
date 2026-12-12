import { jest, describe, it, expect, beforeEach } from "@jest/globals";

const mockCreateWithAutoCode = jest.fn();
const mockCustomerTypeFindOne = jest.fn();

jest.unstable_mockModule("./customer.repository.js", () => ({
  customerRepository: { createWithAutoCode: mockCreateWithAutoCode },
}));
jest.unstable_mockModule("../customer-type/customer-type.model.js", () => ({
  CustomerTypeModel: { findOne: mockCustomerTypeFindOne },
}));

const { customerService } = await import("./customer.service.js");
const { customerCreateSchema } = await import("./customer.validation.js");

describe("customer.service type assignment", () => {
  beforeEach(() => jest.clearAllMocks());

  it("requires a customer type in the create API payload", () => {
    const payload = {
      customerName: "Test Customer",
      address: "Address",
      city: "City",
      country: "Country",
      state: "State",
      pincode: "00000",
      contactPerson: "Person",
      emailId: "person@example.com",
    };

    expect(customerCreateSchema.safeParse({ body: payload, params: {}, query: {} }).success).toBe(false);
    expect(customerCreateSchema.safeParse({
      body: { ...payload, customerTypeId: "507f1f77bcf86cd799439011" },
      params: {},
      query: {},
    }).success).toBe(true);
  });

  it("persists a new customer under the validated customer type", async () => {
    mockCustomerTypeFindOne.mockReturnValue({
      select: () => ({ lean: async () => ({ _id: "type-shipper" }) }),
    });
    mockCreateWithAutoCode.mockResolvedValue({ _id: "customer-1" });

    await customerService.create({
      customerTypeId: "type-shipper",
      customerName: "Test Shipper",
    });

    expect(mockCustomerTypeFindOne).toHaveBeenCalledWith({
      _id: "type-shipper",
      isDeleted: false,
    });
    expect(mockCreateWithAutoCode.mock.calls[0][0]).toMatchObject({
      customerTypeId: "type-shipper",
      customerName: "Test Shipper",
    });
  });

  it("rejects a customer with an invalid or deleted type before saving", async () => {
    mockCustomerTypeFindOne.mockReturnValue({
      select: () => ({ lean: async () => null }),
    });

    await expect(
      customerService.create({
        customerTypeId: "missing-type",
        customerName: "Unclassified Customer",
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(mockCreateWithAutoCode).not.toHaveBeenCalled();
  });
});
