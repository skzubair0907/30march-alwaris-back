import { jest, describe, it, expect, beforeEach } from "@jest/globals";

const mockFindOne = jest.fn();
const mockUpdateOne = jest.fn();
const mockCreateWithAutoValue = jest.fn();

jest.unstable_mockModule("./customer-type.model.js", () => ({
  CustomerTypeModel: { findOne: mockFindOne, updateOne: mockUpdateOne },
}));
jest.unstable_mockModule("../../common/shared-crud/counter.model.js", () => ({
  CounterModel: {},
}));
jest.unstable_mockModule("../../common/shared-crud/resourceRepositoryHelpers.js", () => ({
  createCounterFieldHelpers: () => ({ createWithAutoValue: mockCreateWithAutoValue }),
  escapeRegex: (value) => value,
  findActiveById: jest.fn(),
  runPagedQuery: jest.fn(),
  softDeleteActiveById: jest.fn(),
  updateActiveById: jest.fn(),
}));

const { customerTypeRepository } = await import("./customer-type.repository.js");

describe("customer type master categories", () => {
  beforeEach(() => jest.clearAllMocks());

  it("provisions Shipper and Consignee types when they are missing", async () => {
    mockFindOne.mockResolvedValue(null);

    await customerTypeRepository.ensureMasterTypes();

    expect(mockCreateWithAutoValue.mock.calls.map(([data]) => data.customerType)).toEqual([
      "Shipper",
      "Consignee",
    ]);
  });

  it("keeps existing customer type records and does not duplicate them", async () => {
    mockFindOne.mockResolvedValue({ isDeleted: false });

    await customerTypeRepository.ensureMasterTypes();

    expect(mockCreateWithAutoValue).not.toHaveBeenCalled();
    expect(mockUpdateOne).not.toHaveBeenCalled();
  });
});
