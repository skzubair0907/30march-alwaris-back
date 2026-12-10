function toCustomerDto(doc) {
  return {
    id: String(doc._id),
    code: doc.code,
    customerTypeId: doc.customerTypeId
      ? typeof doc.customerTypeId === "object"
        ? String(doc.customerTypeId._id)
        : String(doc.customerTypeId)
      : "",
    customerType:
      typeof doc.customerTypeId === "object"
        ? doc.customerTypeId.customerType
        : undefined,
    mail: doc.mail === true || doc.mail === "Y",
    customerName: doc.customerName,
    address: doc.address,
    address1: doc.address1 || "",
    address2: doc.address2 || "",
    city: doc.city,
    country: doc.country,
    state: doc.state,
    pincode: doc.pincode,
    contactPerson: doc.contactPerson,
    contactNo: doc.contactNo,
    mobileNo: doc.mobileNo || "",
    serviceTaxNo: doc.serviceTaxNo || "",
    emailId2: doc.emailId2 || "",
    userId: doc.userId || "",
    passwordSet: Boolean(doc.passwordHash),
    emailId: doc.emailId,
    additionalEmailIds: doc.additionalEmailIds || [],
    gstVatNo: doc.gstVatNo,
    creditDays: doc.creditDays,
    stateCode: doc.stateCode,
    panNo: doc.panNo,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export { toCustomerDto };
