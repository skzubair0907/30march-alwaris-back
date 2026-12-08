import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { employeeRepository } from "./employee.repository.js";
import { EmployeeModel } from "./employee.model.js";
import { UserModel } from "../../user/user.model.js";
import { CounterModel } from "../../common/shared-crud/counter.model.js";
import { AppError } from "../../../utils/AppError.js";

async function transaction(work) {
  try {
    return await mongoose.connection.transaction(work);
  } catch (error) {
    if (error.code === 11000)
      throw new AppError(
        "This email already has a login account. Use a different email.",
        409,
      );
    throw error;
  }
}

async function createLogin(employee, passwordHash, session) {
  const existing = await UserModel.findOne({
    email: employee.emailId,
    isDeleted: false,
  }).session(session);
  if (existing)
    throw new AppError(
      "This email already has a login account. Use a different email.",
      409,
    );
  const [user] = await UserModel.create(
    [
      {
        name: employee.employeeName,
        email: employee.emailId,
        passwordHash,
        role: "Operator",
        isActive: employee.isActive,
      },
    ],
    { session },
  );
  employee.userId = user._id;
}

const employeeService = {
  list(params) {
    return employeeRepository.findMany(params);
  },
  async get(id) {
    const employee = await employeeRepository.findById(id);
    if (!employee) throw new AppError("Employee not found", 404);
    return employee;
  },
  async create({ password, ...payload }) {
    const passwordHash = await bcrypt.hash(password, 12);
    return transaction(async (session) => {
      const counter = await CounterModel.findByIdAndUpdate(
        "employeeId",
        { $inc: { seq: 1 } },
        { upsert: true, new: true, session },
      );
      const employee = new EmployeeModel({
        ...payload,
        employeeId: `EMP${String(counter.seq).padStart(6, "0")}`,
      });
      await createLogin(employee, passwordHash, session);
      await employee.save({ session });
      return employee;
    });
  },
  async update(id, { password, ...patch }) {
    const passwordHash = password ? await bcrypt.hash(password, 12) : undefined;
    return transaction(async (session) => {
      const employee = await EmployeeModel.findOne({
        _id: id,
        isDeleted: false,
      }).session(session);
      if (!employee) throw new AppError("Employee not found", 404);
      Object.assign(employee, patch);
      if (employee.userId) {
        const user = await UserModel.findOne({
          _id: employee.userId,
          isDeleted: false,
        }).session(session);
        if (!user)
          throw new AppError(
            "Linked login account is missing. Contact an administrator.",
            409,
          );
        user.name = employee.employeeName;
        user.email = employee.emailId;
        user.isActive = employee.isActive;
        if (passwordHash) user.passwordHash = passwordHash;
        await user.save({ session });
      } else if (passwordHash) {
        await createLogin(employee, passwordHash, session);
      }
      await employee.save({ session });
      return employee;
    });
  },
  async remove(id) {
    return transaction(async (session) => {
      const employee = await EmployeeModel.findOne({
        _id: id,
        isDeleted: false,
      }).session(session);
      if (!employee) throw new AppError("Employee not found", 404);
      employee.isDeleted = true;
      employee.isActive = false;
      employee.deletedAt = new Date();
      if (employee.userId) {
        await UserModel.updateOne(
          { _id: employee.userId },
          {
            $set: {
              isActive: false,
              isDeleted: true,
              deletedAt: employee.deletedAt,
            },
          },
          { session },
        );
      }
      await employee.save({ session });
    });
  },
};

export { employeeService };
