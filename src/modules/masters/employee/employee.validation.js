import { z } from "zod";
import {
  booleanQuerySchema,
  emailSchema,
} from "../../../utils/validationPrimitives.js";
import {
  buildResourceListQuerySchema,
  createResourceCrudSchemas,
} from "../../common/shared-crud/resourceValidationHelpers.js";

const departments = ["HOD", "Marketing", "Accounts", "Other"];
const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password must be at most 72 bytes",
  );

const employeeBodyCreateSchema = z.object({
  password: passwordSchema,
  isActive: z.boolean().optional(),
  isApproved: z.boolean().optional(),
  employeeName: z.string().trim().min(1, "Employee Name is required"),
  department: z.enum(departments),
  address: z.string().trim().min(1, "Address is required"),
  city: z.string().trim().min(1, "City is required"),
  pincode: z.string().trim().min(1, "Pincode is required"),
  state: z.string().trim().min(1, "State is required"),
  country: z.string().trim().min(1, "Country is required"),
  contactNo: z.string().trim().min(1, "Contact No is required"),
  emailId: emailSchema("Invalid Email ID"),
});

const employeeBodyUpdateSchema = z.object({
  password: passwordSchema.optional(),
  isActive: z.boolean().optional(),
  isApproved: z.boolean().optional(),
  employeeName: z.string().trim().min(1).optional(),
  department: z.enum(departments).optional(),
  address: z.string().trim().min(1).optional(),
  city: z.string().trim().min(1).optional(),
  pincode: z.string().trim().min(1).optional(),
  state: z.string().trim().min(1).optional(),
  country: z.string().trim().min(1).optional(),
  contactNo: z.string().trim().min(1).optional(),
  emailId: emailSchema().optional(),
});

const employeeListQuerySchema = buildResourceListQuerySchema({
  sortByEnum: z.enum(["createdAt", "employeeId", "employeeName"]),
  extraQueryShape: {
    department: z.enum(departments).optional(),
    isActive: booleanQuerySchema,
    isApproved: booleanQuerySchema,
  },
});

const {
  createSchema: employeeCreateSchema,
  updateSchema: employeeUpdateSchema,
  getSchema: employeeGetSchema,
  deleteSchema: employeeDeleteSchema,
  listSchema: employeeListSchema,
} = createResourceCrudSchemas({
  createBodySchema: employeeBodyCreateSchema,
  updateBodySchema: employeeBodyUpdateSchema,
  listQuerySchema: employeeListQuerySchema,
});

export {
  employeeCreateSchema,
  employeeUpdateSchema,
  employeeGetSchema,
  employeeDeleteSchema,
  employeeListSchema,
};
