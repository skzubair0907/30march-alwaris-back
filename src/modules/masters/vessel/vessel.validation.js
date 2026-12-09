import { z } from "zod";
import {
  buildResourceListQuerySchema,
  createResourceCrudSchemas,
} from "../../common/shared-crud/resourceValidationHelpers.js";

const vesselBodyCreateSchema = z.object({
  vesselCode: z.string().trim().min(1, "Vessel Code is required"),
  vesselName: z.string().trim().min(1, "Vessel Name is required"),
  imoCode: z.string().trim().min(1, "IMO Code is required"),
});

const vesselBodyUpdateSchema = z.object({
  vesselCode: z.string().trim().min(1).optional(),
  vesselName: z.string().trim().min(1).optional(),
  imoCode: z.string().trim().min(1).optional(),
});

const vesselListQuerySchema = buildResourceListQuerySchema({
  sortByEnum: z.enum(["createdAt", "vesselName", "code"]),
});

const {
  createSchema: vesselCreateSchema,
  updateSchema: vesselUpdateSchema,
  getSchema: vesselGetSchema,
  deleteSchema: vesselDeleteSchema,
  listSchema: vesselListSchema,
} = createResourceCrudSchemas({
  createBodySchema: vesselBodyCreateSchema,
  updateBodySchema: vesselBodyUpdateSchema,
  listQuerySchema: vesselListQuerySchema,
});

export {
  vesselCreateSchema,
  vesselUpdateSchema,
  vesselGetSchema,
  vesselDeleteSchema,
  vesselListSchema,
};
