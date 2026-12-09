function toVesselDto(doc) {
  return {
    id: String(doc._id),
    code: typeof doc.code === "number" ? doc.code : null,
    vesselCode: doc.vesselCode || "",
    vesselName: doc.vesselName,
    imoCode: doc.imoCode || "",
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export { toVesselDto };
