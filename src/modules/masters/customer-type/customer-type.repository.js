import { CustomerTypeModel } from "./customer-type.model.js";
import { CounterModel } from "../../common/shared-crud/counter.model.js";
import {
  createCounterFieldHelpers,
  escapeRegex,
  findActiveById,
  runPagedQuery,
  softDeleteActiveById,
  updateActiveById,
} from "../../common/shared-crud/resourceRepositoryHelpers.js";

const codeHelpers = createCounterFieldHelpers({
  model: CustomerTypeModel,
  counterModel: CounterModel,
  counterId: "customerTypeCode",
  fieldName: "code",
});

const customerTypeRepository = {
  async ensureMasterTypes() {
    for (const customerType of ["Shipper", "Consignee"]) {
      const matcher = {
        customerType: { $regex: `^${escapeRegex(customerType)}$`, $options: "i" },
      };
      let existing = await CustomerTypeModel.findOne(matcher);
      if (existing) {
        if (existing.isDeleted) {
          await CustomerTypeModel.updateOne(
            { _id: existing._id },
            { $set: { isDeleted: false, deletedAt: null } },
          );
        }
        continue;
      }

      try {
        await codeHelpers.createWithAutoValue({ customerType });
      } catch (error) {
        // A concurrent request may have created this unique type already.
        if (error?.code !== 11000 || !(await CustomerTypeModel.findOne(matcher))) {
          throw error;
        }
      }
    }
  },

  async createWithAutoCode(data) {
    return codeHelpers.createWithAutoValue(data);
  },

  findById(id) {
    return findActiveById(CustomerTypeModel, id);
  },

  async findMany({ search, page, limit, sortBy, sortDir }) {
    const q = { isDeleted: false };

    if (search) {
      const safeSearch = escapeRegex(search);
      q.customerType = { $regex: safeSearch, $options: "i" };
    }

    return runPagedQuery({
      model: CustomerTypeModel,
      query: q,
      page,
      limit,
      sortBy,
      sortDir,
    });
  },

  updateById(id, patch) {
    return updateActiveById(CustomerTypeModel, id, patch);
  },

  softDeleteById(id) {
    return softDeleteActiveById(CustomerTypeModel, id);
  },
};

export { customerTypeRepository };
