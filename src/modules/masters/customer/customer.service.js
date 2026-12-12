import bcrypt from "bcryptjs";
import { customerRepository } from "./customer.repository.js";
import { CustomerTypeModel } from "../customer-type/customer-type.model.js";
import { createResourceService } from "../../common/shared-crud/createResourceService.js";
import { AppError } from "../../../utils/AppError.js";

const customerService = createResourceService({
  repository: customerRepository,
  notFoundMessage: "Customer not found",
  createMethod: "createWithAutoCode",
  beforeCreate: async (payload) => {
    const customerType = await CustomerTypeModel.findOne({ _id: payload.customerTypeId, isDeleted: false }).select("_id").lean();
    if (!customerType) throw new AppError("A valid customer type is required", 400);
    if (payload.password) payload.passwordHash = await bcrypt.hash(payload.password, 12);
    delete payload.password;
  },
  beforeUpdate: async (patch) => {
    if (patch.customerTypeId) {
      const customerType = await CustomerTypeModel.findOne({ _id: patch.customerTypeId, isDeleted: false }).select("_id").lean();
      if (!customerType) throw new AppError("A valid customer type is required", 400);
    }
    if (patch.password) patch.passwordHash = await bcrypt.hash(patch.password, 12);
    delete patch.password;
  },
  mapCreatePayload: (payload) => ({
    customerTypeId: payload.customerTypeId,
    mail: payload.mail ?? false,
    customerName: payload.customerName,
    address: payload.address,
    address1: payload.address1 || "",
    address2: payload.address2 || "",
    city: payload.city,
    country: payload.country,
    state: payload.state,
    pincode: payload.pincode,
    contactPerson: payload.contactPerson,
    contactNo: payload.contactNo,
    mobileNo: payload.mobileNo || "",
    serviceTaxNo: payload.serviceTaxNo || "",
    emailId2: payload.emailId2 || "",
    userId: payload.userId || "",
    passwordHash: payload.passwordHash || "",
    emailId: payload.emailId,
    additionalEmailIds: payload.additionalEmailIds || [],
    gstVatNo: payload.gstVatNo || "",
    creditDays: typeof payload.creditDays === "number" ? payload.creditDays : 0,
    stateCode: payload.stateCode || "",
    panNo: payload.panNo || "",
  }),
  mapUpdatePatch: (patch) => {
    const next = { ...patch };
    if (next.mail !== undefined) next.mail = next.mail === true || next.mail === "Y";
    if (next.emailId2 !== undefined) next.emailId2 = next.emailId2 || "";
    if (next.userId !== undefined) next.userId = next.userId || "";
    if (next.passwordHash === undefined) delete next.passwordHash;
    delete next.password;
    return next;
  },
});

export { customerService };
