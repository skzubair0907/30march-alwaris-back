import mongoose from "mongoose";

const VesselSchema = new mongoose.Schema(
  {
    vesselCode: { type: String, trim: true, default: "" },
    code: { type: Number, unique: true, sparse: true },
    vesselName: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    imoCode: { type: String, trim: true, default: "" },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

VesselSchema.index({ vesselName: "text" });

const VesselModel = mongoose.model("Vessel", VesselSchema);

export { VesselModel };
