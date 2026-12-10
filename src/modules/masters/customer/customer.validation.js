import { z } from "zod";

import {
  objectIdSchema,
  emailSchema,
} from "../../../utils/validationPrimitives.js";
import {
  buildResourceListQuerySchema,
  createResourceCrudSchemas,
} from "../../common/shared-crud/resourceValidationHelpers.js";

const emailListSchema = z.array(emailSchema("Invalid Email ID")).max(20);
const mailSchema = z
  .union([z.boolean(), z.string().trim()])
  .optional()
  .transform((value) =>
    value === undefined ? undefined : value === true || value === "Y" || value === "true",
  );
const optionalEmailSchema = z.union([z.literal(""), emailSchema("Invalid Email ID")]);

const customerBodyCreateSchema = z.object({
  customerTypeId: objectIdSchema.optional(),
  mail: mailSchema,
  customerName: z.string().trim().min(1, "Customer Name is required"),
  address: z.string().trim().min(1, "Address is required"),
  address1: z.string().trim().optional(),
  address2: z.string().trim().optional(),
  city: z.string().trim().min(1, "City is required"),
  country: z.string().trim().min(1, "Country is required"),
  state: z.string().trim().min(1, "State is required"),
  pincode: z.string().trim().min(1, "Pincode is required"),
  contactPerson: z.string().trim().min(1, "Contact Person is required"),
  contactNo: z.string().trim().optional(),
  mobileNo: z.string().trim().optional(),
  serviceTaxNo: z.string().trim().optional(),
  emailId2: optionalEmailSchema.optional(),
  userId: z.string().trim().optional(),
  password: z.string().optional(),
  emailId: emailSchema("Invalid Email ID"),
  additionalEmailIds: emailListSchema.optional(),
  gstVatNo: z.string().trim().optional(),
  creditDays: z.number().int().min(0).optional(),
  stateCode: z.string().trim().optional(),
  panNo: z.string().trim().optional(),
});

const customerBodyUpdateSchema = z.object({
  customerTypeId: objectIdSchema.optional(),
  mail: mailSchema,
  customerName: z.string().trim().min(1).optional(),
  address: z.string().trim().min(1).optional(),
  address1: z.string().trim().optional(),
  address2: z.string().trim().optional(),
  city: z.string().trim().min(1).optional(),
  country: z.string().trim().min(1).optional(),
  state: z.string().trim().min(1).optional(),
  pincode: z.string().trim().min(1).optional(),
  contactPerson: z.string().trim().min(1).optional(),
  contactNo: z.string().trim().optional(),
  mobileNo: z.string().trim().optional(),
  serviceTaxNo: z.string().trim().optional(),
  emailId2: optionalEmailSchema.optional(),
  userId: z.string().trim().optional(),
  password: z.string().optional(),
  emailId: emailSchema().optional(),
  additionalEmailIds: emailListSchema.optional(),
  gstVatNo: z.string().trim().optional(),
  creditDays: z.number().int().min(0).optional(),
  stateCode: z.string().trim().optional(),
  panNo: z.string().trim().optional(),
});

const customerListQuerySchema = buildResourceListQuerySchema({
  sortByEnum: z.enum(["createdAt", "code", "customerName"]),
  extraQueryShape: {
    customerTypeId: objectIdSchema.optional(),
  },
});

const {
  createSchema: customerCreateSchema,
  updateSchema: customerUpdateSchema,
  getSchema: customerGetSchema,
  deleteSchema: customerDeleteSchema,
  listSchema: customerListSchema,
} = createResourceCrudSchemas({
  createBodySchema: customerBodyCreateSchema,
  updateBodySchema: customerBodyUpdateSchema,
  listQuerySchema: customerListQuerySchema,
});

export {
  customerCreateSchema,
  customerUpdateSchema,
  customerGetSchema,
  customerDeleteSchema,
  customerListSchema,
};
