import { jest, describe, it, expect, beforeEach } from "@jest/globals";
import bcrypt from "bcryptjs";

// Exercise real bcrypt without paying the production work factor in every unit test.
const realHash = bcrypt.hash.bind(bcrypt);
jest
  .spyOn(bcrypt, "hash")
  .mockImplementation((password) => realHash(password, 4));
jest.setTimeout(30000);
const session = {};
let employee;
let user;
const saveEmployee = jest.fn();
const saveUser = jest.fn();
const createUser = jest.fn();
const findUser = jest.fn();
const updateUser = jest.fn();
const findEmployee = jest.fn();
const transaction = jest.fn(async (work) => work(session));

class Employee {
  constructor(data) {
    Object.assign(this, { isActive: true }, data);
  }
  save(options) {
    return saveEmployee(this, options);
  }
}
Employee.findOne = findEmployee;

jest.unstable_mockModule("mongoose", () => ({
  default: { connection: { transaction } },
}));
jest.unstable_mockModule("./employee.model.js", () => ({
  EmployeeModel: Employee,
}));
jest.unstable_mockModule("../../user/user.model.js", () => ({
  UserModel: { findOne: findUser, create: createUser, updateOne: updateUser },
}));
jest.unstable_mockModule("../../common/shared-crud/counter.model.js", () => ({
  CounterModel: { findByIdAndUpdate: jest.fn(async () => ({ seq: 1 })) },
}));
jest.unstable_mockModule("./employee.repository.js", () => ({
  employeeRepository: { findMany: jest.fn(), findById: jest.fn() },
}));
const { employeeService } = await import("./employee.service.js");
const { employeeCreateSchema, employeeUpdateSchema } =
  await import("./employee.validation.js");
const { toEmployeeDto } = await import("./employee.dto.js");

const details = {
  employeeName: "Test Employee",
  emailId: "employee@example.com",
  department: "Other",
  address: "Test address",
  city: "Mumbai",
  pincode: "400001",
  state: "Maharashtra",
  country: "India",
  contactNo: "1234567890",
  isActive: true,
};
const password = "EmployeeTest123!";
beforeEach(() => {
  jest.clearAllMocks();
  employee = new Employee({ ...details, _id: "employee1", userId: "user1" });
  user = {
    _id: "user1",
    role: "Operator",
    passwordHash: "existing-hash",
    save: saveUser,
  };
  findEmployee.mockImplementation(() => ({ session: async () => employee }));
  findUser.mockImplementation(() => ({ session: async () => user }));
  createUser.mockResolvedValue([{ _id: "user1" }]);
  saveEmployee.mockResolvedValue(undefined);
  saveUser.mockResolvedValue(undefined);
});

describe("employee login", () => {
  it("requires a password on creation and rejects weak or oversized UTF-8 passwords", () => {
    const request = { body: details, params: {}, query: {} };
    expect(employeeCreateSchema.safeParse(request).success).toBe(false);
    for (const invalid of ["short", String.fromCodePoint(233).repeat(37)]) {
      expect(
        employeeCreateSchema.safeParse({
          ...request,
          body: { ...details, password: invalid },
        }).success,
      ).toBe(false);
    }
    expect(
      employeeCreateSchema.safeParse({
        ...request,
        body: { ...details, password },
      }).success,
    ).toBe(true);
    expect(
      employeeUpdateSchema.safeParse({
        body: { city: "Delhi" },
        params: { id: "507f1f77bcf86cd799439011" },
        query: {},
      }).success,
    ).toBe(true);
  });

  it("creates a linked Operator with a usable hashed password in one transaction", async () => {
    user = null;
    const result = await employeeService.create({ ...details, password });
    const [account] = createUser.mock.calls[0][0];
    expect(bcrypt.hash).toHaveBeenCalledWith(password, 12);
    expect(account.role).toBe("Operator");
    expect(account.email).toBe(details.emailId);
    expect(account.password).toBeUndefined();
    expect(await bcrypt.compare(password, account.passwordHash)).toBe(true);
    expect(result.userId).toBe("user1");
    expect(result.password).toBeUndefined();
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(createUser.mock.calls[0][1]).toEqual({ session });
    expect(saveEmployee.mock.calls[0][1]).toEqual({ session });
    expect(toEmployeeDto(result).passwordHash).toBeUndefined();
    expect(toEmployeeDto(result).hasLogin).toBe(true);
  });

  it("rejects an existing login without linking to or resetting that account", async () => {
    await expect(
      employeeService.create({ ...details, password }),
    ).rejects.toThrow("already has a login");
    expect(createUser).not.toHaveBeenCalled();
    expect(saveEmployee).not.toHaveBeenCalled();
    expect(saveUser).not.toHaveBeenCalled();
  });

  it("propagates employee save failure to the transaction so both writes can roll back", async () => {
    user = null;
    saveEmployee.mockRejectedValueOnce(new Error("database write failed"));
    await expect(
      employeeService.create({ ...details, password }),
    ).rejects.toThrow("database write failed");
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(createUser.mock.calls[0][1].session).toBe(
      saveEmployee.mock.calls[0][1].session,
    );
  });

  it("enables login for an existing employee when a password is supplied", async () => {
    employee.userId = null;
    user = null;
    const result = await employeeService.update("employee1", { password });
    expect(result.userId).toBe("user1");
    expect(
      await bcrypt.compare(
        password,
        createUser.mock.calls[0][0][0].passwordHash,
      ),
    ).toBe(true);
  });

  it("preserves an existing password while synchronizing email and inactive status", async () => {
    await employeeService.update("employee1", {
      emailId: "new@example.com",
      isActive: false,
    });
    expect(user.email).toBe("new@example.com");
    expect(user.isActive).toBe(false);
    expect(user.passwordHash).toBe("existing-hash");
    expect(saveUser).toHaveBeenCalledWith({ session });
  });

  it("resets a linked account password without changing its role", async () => {
    await employeeService.update("employee1", { password });
    expect(await bcrypt.compare(password, user.passwordHash)).toBe(true);
    expect(user.role).toBe("Operator");
  });

  it("does not invent a login when editing a legacy employee without a password", async () => {
    employee.userId = null;
    await employeeService.update("employee1", { city: "Delhi" });
    expect(createUser).not.toHaveBeenCalled();
    expect(findUser).not.toHaveBeenCalled();
  });

  it("disables the linked account when deleting an employee", async () => {
    await employeeService.remove("employee1");
    expect(updateUser.mock.calls[0][1].$set).toMatchObject({
      isActive: false,
      isDeleted: true,
    });
    expect(updateUser.mock.calls[0][2]).toEqual({ session });
    expect(employee.isDeleted).toBe(true);
  });
});
