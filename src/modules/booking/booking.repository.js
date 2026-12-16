import { BookingModel } from "./booking.model.js";
import { CounterModel } from "../common/shared-crud/counter.model.js";
import { CustomerModel } from "../masters/customer/customer.model.js";
import { PortModel } from "../masters/port/port.model.js";
import {
  findActiveById,
  runPagedQuery,
  softDeleteActiveById,
  updateActiveById,
} from "../common/shared-crud/resourceRepositoryHelpers.js";

const BOOKING_POPULATE = [
  { path: "rateAgreedBy", select: "employeeName" },
  { path: "bookingParty", select: "customerName" },
  { path: "kindAttention", select: "employeeName" },
  { path: "portOfLoading", select: "portName" },
  { path: "portOfDestination", select: "portName" },
  { path: "blPrefixLine", select: "lineOfBix" },
  { path: "inlandFrom", select: "portName" },
  { path: "transshipment1", select: "portName" },
  { path: "transshipment2", select: "portName" },
  { path: "transshipment3", select: "portName" },
  { path: "inlandTo", select: "portName" },
  { path: "inlandFromAgent", select: "vendorName" },
  { path: "portOfLoadingAgent", select: "vendorName" },
  { path: "transshipment1Agent", select: "vendorName" },
  { path: "transshipment2Agent", select: "vendorName" },
  { path: "transshipment3Agent", select: "vendorName" },
  { path: "portOfDestinationAgent", select: "vendorName" },
  { path: "inlandToAgent", select: "vendorName" },
  { path: "deliveryAgent", select: "vendorName" },
  { path: "deliveryAgentBranch", select: "vendorName" },
  { path: "terms", select: "terms" },
  { path: "lineOfBix", select: "lineOfBix" },
  { path: "shipmentDetails.vessel", select: "vesselName" },
  { path: "shipmentDetails.gateOfPort", select: "portName" },
  { path: "shipmentDetails.carrier", select: "vendorName" },
  { path: "shipmentDetails.containerLine", select: "lineOfBix" },
  { path: "billingParty", select: "customerName" },
  { path: "incomeDetails.incomeBillingParty", select: "customerName" },
  { path: "incomeDetails.chargeDescription", select: "description" },
  { path: "expenseDetails.vendor", select: "vendorName customerName" },
  { path: "expenseDetails.chargeDescription", select: "description" },
];

const BOOKING_LIST_POPULATE = [
  { path: "bookingParty", select: "customerName" },
  { path: "portOfLoading", select: "portName" },
  { path: "portOfDestination", select: "portName" },
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function referenceIds(Model, field, value, condition) {
  const escaped = escapeRegex(value);
  const regex = new RegExp(condition === "equals" ? `^${escaped}$` : escaped, "i");
  return Model.find({ isDeleted: false, [field]: regex }).distinct("_id");
}

const bookingRepository = {
  async getNextJobNo() {
    const latestBooking = await BookingModel.findOne({})
      .sort({ jobNo: -1 })
      .select("jobNo")
      .lean();
    return Number(latestBooking?.jobNo ?? 0) + 1;
  },

  async createWithAutoJobNo(data, maxRetries = 5) {
    const bookingData = { ...data };
    delete bookingData.reservedJobNo;

    for (let attempt = 0; attempt < maxRetries; attempt += 1) {
      const jobNo = await this.getNextJobNo();
      try {
        return await new BookingModel({ ...bookingData, jobNo }).save();
      } catch (error) {
        const isJobNoCollision =
          error.code === 11000 && error.keyPattern?.jobNo === 1;
        if (!isJobNoCollision || attempt === maxRetries - 1) throw error;
      }
    }

    throw new Error("Failed to generate a unique booking number.");
  },

  async getNextGeneratedReference() {
    const counter = await CounterModel.findByIdAndUpdate(
      "bookingGeneratedReference",
      { $inc: { seq: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();

    return `REF-${String(counter.seq).padStart(4, "0")}`;
  },

  async getNextGeneratedDoNo() {
    const counter = await CounterModel.findByIdAndUpdate(
      "bookingDoNo",
      { $inc: { seq: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();
    return `DO-${String(counter.seq).padStart(6, "0")}`;
  },

  findById(id) {
    return findActiveById(BookingModel, id, BOOKING_POPULATE);
  },

  async findMany({ search, page, limit, sortBy, sortDir, fromDate, toDate, criteria, condition = "contains", value }) {
    const q = { isDeleted: false };
    const clauses = [];
    if (search) {
      const asNumber = Number(search);
      const hasNumber =
        !Number.isNaN(asNumber) && String(asNumber) === String(search).trim();

      if (hasNumber) {
        clauses.push({ $or: [{ $text: { $search: search } }, { jobNo: asNumber }] });
      } else {
        clauses.push({ $text: { $search: search } });
      }
    }
    if (fromDate || toDate) {
      const jobDate = {};
      if (fromDate) jobDate.$gte = new Date(`${fromDate}T00:00:00.000Z`);
      if (toDate) jobDate.$lt = new Date(new Date(`${toDate}T00:00:00.000Z`).getTime() + 86400000);
      clauses.push({ jobDate });
    }
    if (value?.trim()) {
      const term = value.trim();
      const escaped = escapeRegex(term);
      const pattern = condition === "equals" ? `^${escaped}$` : escaped;
      const regex = new RegExp(pattern, "i");
      const numeric = Number(term);
      const exactNumeric = Number.isFinite(numeric) && String(numeric) === term;
      const bookingNumberMatch = condition === "equals" && exactNumeric
        ? { jobNo: numeric }
        : { $expr: { $regexMatch: { input: { $toString: "$jobNo" }, regex: pattern, options: "i" } } };
      let match;
      switch (criteria ?? "all") {
        case "bookingNo":
          match = bookingNumberMatch;
          break;
        case "doNo":
          match = { "shipmentDetails.doNo": regex };
          break;
        case "bookingParty":
          match = { bookingParty: { $in: await referenceIds(CustomerModel, "customerName", term, condition) } };
          break;
        case "portOfLoading":
          match = { portOfLoading: { $in: await referenceIds(PortModel, "portName", term, condition) } };
          break;
        case "portOfDestination":
          match = { portOfDestination: { $in: await referenceIds(PortModel, "portName", term, condition) } };
          break;
        default: {
          const customerIds = await referenceIds(CustomerModel, "customerName", term, condition);
          const portIds = await referenceIds(PortModel, "portName", term, condition);
          match = { $or: [
            bookingNumberMatch,
            { shipper: regex },
            { consignee: regex },
            { mbl: regex },
            { orderReference: regex },
            { portnetRefNo: regex },
            { attention: regex },
            { statusRemarks: regex },
            { "shipmentDetails.doNo": regex },
            { "shipmentDetails.hbl": regex },
            { "shipmentDetails.containerNo": regex },
            { "shipmentDetails.generatedReference": regex },
            { "shipmentDetails.commodity": regex },
            { "shipmentDetails.commodityDescription": regex },
            { bookingParty: { $in: customerIds } },
            { portOfLoading: { $in: portIds } },
            { portOfDestination: { $in: portIds } },
          ] };
        }
      }
      clauses.push(match);
    }
    if (clauses.length) q.$and = clauses;

    return runPagedQuery({
      model: BookingModel,
      query: q,
      page,
      limit,
      sortBy,
      sortDir,
      populate: BOOKING_LIST_POPULATE,
    });
  },

  updateById(id, patch) {
    return updateActiveById(BookingModel, id, patch, BOOKING_POPULATE);
  },

  softDeleteById(id) {
    return softDeleteActiveById(BookingModel, id);
  },
};

export { bookingRepository };
