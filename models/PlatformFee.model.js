import mongoose from "mongoose";

const { Schema } = mongoose;

const PlatformFeeSchema = new Schema(
  {
    fees: {
      type: Number,
      required: true,
      min: 0,
    },

    createdAdminId: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
    updatedAdminId: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
  },
  { timestamps: true }
);

const PlatformFee = mongoose.model("PlatformFee", PlatformFeeSchema);

export default PlatformFee;
