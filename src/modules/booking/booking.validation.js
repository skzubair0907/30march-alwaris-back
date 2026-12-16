import { z } from "zod";
import {
  objectIdSchema,
  searchSchema,
  emptyObjectPassthroughSchema,
} from "../../utils/validationPrimitives.js";
import {
  buildResourceListQuerySchema,
  createResourceCrudSchemas,
} from "../common/shared-crud/resourceValidationHelpers.js";

const modeOptions = ["Air", "Sea", "Road"];
const exportOptions = ["Export", "Import", "Cross Trade"];
const lineOptions = ["ACL", "AGL", "ASR"];
const statusOptions = ["Pending", "Done", "Cancel"];
const sizeOptions = ["20", "40", "45"];
const typeOptions = [
  "DC",
  "DV",
  "FR",
  "GP",
  "GV",
  "HC",
  "HD",
  "HQ",
  "ISO",
  "OT",
  "RF",
  "SD",
  "SR",
];
const currencyOptions = ["USD", "AED"];
const chargedPerOptions = ["DOCS", "CONT"];

const isoDateStringSchema = z
  .string()
  .trim()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date");

const bookingIncomeDetailSchema = z.object({
  incomeBillingPartyId: objectIdSchema,
  chargeDescriptionId: objectIdSchema,
  chargedPer: z.enum(chargedPerOptions).default("DOCS"),
  qty: z.number().min(1).default(1),
  rate: z.number().min(0).default(0),
  currency: z.enum(currencyOptions).default("AED"),
  size: z.enum(sizeOptions).default("20"),
  type: z.enum(typeOptions).default("GP"),
  amount: z.number().min(0).default(0),
  exRate: z.number().min(0).default(1),
  remarks: z.string().trim().optional().default(""),
});

const bookingExpenseDetailSchema = z.object({
  vendorId: objectIdSchema,
  chargeDescriptionId: objectIdSchema,
  chargedPer: z.enum(chargedPerOptions).default("DOCS"),
  qty: z.number().min(1).default(1),
  rate: z.number().min(0).default(0),
  currency: z.enum(currencyOptions).default("AED"),
  size: z.enum(sizeOptions).default("20"),
  type: z.enum(typeOptions).default("GP"),
  amount: z.number().min(0).default(0),
  exRate: z.number().min(0).default(1),
  invoiceNo: z.string().trim().optional().default(""),
  date: isoDateStringSchema,
  remarks: z.string().trim().optional().default(""),
});

const bookingShipmentDetailSchema = z.object({
  generatedReference: z.string().trim().min(1),
  doNo: z.string().trim().optional().default(""),
  gateOfPort: objectIdSchema.nullable().optional(),
  lineCode: z.string().trim().optional().default(""),
  viaNo: z.string().trim().optional().default(""),
  rotationNo: z.string().trim().optional().default(""),
  ita: z.string().trim().optional().default(""),
  cutOff: z.string().trim().optional().default(""),
  cutOffTime: z.string().trim().optional().default(""),
  docCut: z.string().trim().optional().default(""),
  docCutTime: z.string().trim().optional().default(""),
  siCut: z.string().trim().optional().default(""),
  siCutTime: z.string().trim().optional().default(""),
  loadlistCut: z.string().trim().optional().default(""),
  loadlistCutTime: z.string().trim().optional().default(""),
  carrier: objectIdSchema.nullable().optional(),
  freightPerContainer: z.number().min(0).optional().default(0),
  thcPerContainer: z.number().min(0).optional().default(0),
  weightPerContainer: z.number().min(0).optional().default(0),
  class: z.string().trim().optional().default(""),
  unNo: z.string().trim().optional().default(""),
  depot: z.string().trim().optional().default(""),
  saCode: z.string().trim().optional().default(""),
  shipId: z.string().trim().optional().default(""),
  scnCode: z.string().trim().optional().default(""),
  shipmentStatus: z.string().trim().optional().default("FCL"),
  noOfBl: z.number().min(0).optional().default(0),
  portDoNo: z.string().trim().optional().default(""),
  shipperName: z.string().trim().optional().default(""),
  feederVessel: z.string().trim().optional().default(""),
  feederVoyage: z.string().trim().optional().default(""),
  feederEtd: z.string().trim().optional().default(""),
  commodityDescription: z.string().trim().optional().default(""),
  salesDiscount: z.number().optional().default(0),
  containerLine: objectIdSchema.nullable().optional(),
  containerNo: z.string().trim().optional().default(""),
  qty: z.number().min(1).default(1),
  currency: z.enum(currencyOptions).default("AED"),
  size: z.enum(sizeOptions).default("20"),
  type: z.enum(typeOptions).default("GP"),
  commodity: z.string().trim().optional().default(""),
  netWeight: z.number().min(0).default(0),
  grossWeight: z.number().min(0).default(0),
  volume: z.number().min(0).default(0),
  vessel: objectIdSchema.nullable().optional(),
  voyage: z.string().trim().optional().default(""),
  etd: isoDateStringSchema,
  eta: isoDateStringSchema,
  hbl: z.string().trim().optional().default(""),
  remarks: z.string().trim().optional().default(""),
});

const bookingBodyCreateSchema = z.object({
  jobDate: isoDateStringSchema,
  rateAgreedBy: objectIdSchema.nullable().optional(),
  bookingParty: objectIdSchema.nullable().optional(),
  kindAttention: objectIdSchema.nullable().optional(),
  attention: z.string().trim().optional().default(""),
  doValidity: z.string().trim().optional().default(""),
  freeDayExportLineDetention: z.number().min(0).optional().default(0),
  freeDayImportLineDetention: z.number().min(0).optional().default(0),
  freeDayExportDemDetention: z.number().min(0).optional().default(0),
  freeDayImportDemDetention: z.number().min(0).optional().default(0),
  portnetRefNo: z.string().trim().optional().default(""),
  blPrefixLine: objectIdSchema.nullable().optional(),
  inlandFrom: objectIdSchema.nullable().optional(),
  inlandFromAgent: objectIdSchema.nullable().optional(),
  portOfLoadingAgent: objectIdSchema.nullable().optional(),
  transshipment1: objectIdSchema.nullable().optional(),
  transshipment1Agent: objectIdSchema.nullable().optional(),
  transshipment2: objectIdSchema.nullable().optional(),
  transshipment2Agent: objectIdSchema.nullable().optional(),
  transshipment3: objectIdSchema.nullable().optional(),
  transshipment3Agent: objectIdSchema.nullable().optional(),
  portOfDestinationAgent: objectIdSchema.nullable().optional(),
  inlandTo: objectIdSchema.nullable().optional(),
  inlandToAgent: objectIdSchema.nullable().optional(),
  deliveryAgent: objectIdSchema.nullable().optional(),
  deliveryAgentBranch: objectIdSchema.nullable().optional(),
  paymode: z.string().trim().optional().default("Prepaid"),
  detentionTariff: z.string().trim().optional().default("$"),
  nomination: z.boolean().optional().default(false),
  statusRemarks: z.string().optional().default(""),
  srrMailBody: z.string().optional().default(""),
  shipper: z.string().trim().optional().default(""),
  consignee: z.string().trim().optional().default(""),
  modeOfTransport: z.enum(modeOptions).default("Sea"),
  exportImport: z.enum(exportOptions).default("Export"),
  portOfLoading: objectIdSchema.nullable().optional(),
  portOfDestination: objectIdSchema.nullable().optional(),
  line: z.enum(lineOptions).nullable().optional(),
  status: z.enum(statusOptions).default("Pending"),
  terms: objectIdSchema.nullable().optional(),
  lineOfBix: objectIdSchema.nullable().optional(),
  mbl: z.string().trim().optional().default(""),
  orderReference: z.string().trim().optional().default(""),
  defaultCurrency: z.enum(currencyOptions).default("AED"),
  billingParty: objectIdSchema.nullable().optional(),
  shipmentDetails: z.array(bookingShipmentDetailSchema).min(1),
  incomeDetails: z.array(bookingIncomeDetailSchema).optional().default([]),
  expenseDetails: z.array(bookingExpenseDetailSchema).optional().default([]),
});

const bookingBodyUpdateSchema = bookingBodyCreateSchema.partial();

const bookingListQuerySchema = buildResourceListQuerySchema({
  sortByEnum: z.enum(["createdAt", "jobNo", "jobDate"]),
  extraQueryShape: {
    search: searchSchema.optional(),
    fromDate: z.union([z.string().date(), z.literal("")]).optional(),
    toDate: z.union([z.string().date(), z.literal("")]).optional(),
    criteria: z.enum(["all", "bookingNo", "doNo", "bookingParty", "portOfLoading", "portOfDestination"]).optional(),
    condition: z.enum(["contains", "equals"]).optional(),
    value: z.string().trim().max(200).optional(),
  },
});

const {
  createSchema: baseBookingCreateSchema,
  updateSchema: bookingUpdateSchema,
  getSchema: bookingGetSchema,
  deleteSchema: bookingDeleteSchema,
  listSchema: bookingListSchema,
} = createResourceCrudSchemas({
  createBodySchema: bookingBodyCreateSchema,
  updateBodySchema: bookingBodyUpdateSchema,
  listQuerySchema: bookingListQuerySchema,
});

const bookingCreateSchema = baseBookingCreateSchema;

const bookingNextReferenceSchema = z.object({
  body: emptyObjectPassthroughSchema,
  params: emptyObjectPassthroughSchema,
  query: emptyObjectPassthroughSchema,
});

const bookingNextJobNoSchema = bookingNextReferenceSchema;
const bookingSendMailSchema = z.object({
  body: emptyObjectPassthroughSchema,
  params: z.object({ id: objectIdSchema }),
  query: emptyObjectPassthroughSchema,
});

export {
  bookingCreateSchema,
  bookingUpdateSchema,
  bookingGetSchema,
  bookingDeleteSchema,
  bookingListSchema,
  bookingNextReferenceSchema,
  bookingNextJobNoSchema,
  bookingSendMailSchema,
};
