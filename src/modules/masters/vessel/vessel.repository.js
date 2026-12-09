import { VesselModel } from "./vessel.model.js";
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
  model: VesselModel,
  counterModel: CounterModel,
  counterId: "vesselCode",
  fieldName: "code",
});

const vesselRepository = {
  async createWithAutoCode(data) {
    return codeHelpers.createWithAutoValue(data);
  },

  findById(id) {
    return findActiveById(VesselModel, id);
  },

  async findMany({ search, page, limit, sortBy, sortDir }) {
    const q = { isDeleted: false };

    if (search) {
      const safeSearch = escapeRegex(search);
      q.$or = [
        { vesselCode: { $regex: safeSearch, $options: "i" } },
        { vesselName: { $regex: safeSearch, $options: "i" } },
        { imoCode: { $regex: safeSearch, $options: "i" } },
      ];
    }

    return runPagedQuery({
      model: VesselModel,
      query: q,
      page,
      limit,
      sortBy,
      sortDir,
    });
  },

  updateById(id, patch) {
    return updateActiveById(VesselModel, id, patch);
  },

  softDeleteById(id) {
    return softDeleteActiveById(VesselModel, id);
  },
};

export { vesselRepository };
