import mongoose from "mongoose";

const { Schema } = mongoose;

const ServiceSchema = new Schema(
  {
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    treatmentName: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    fees: {
      type: Number,
      required: true,
    },
    duration: {
      type: Number,
      required: true,
    },
    limit: {
      type: Number,
      required: true,
      default: 1,
    },
    clinicId: {
      type: Schema.Types.ObjectId,
      ref: "Clinic",
      required: true,
    },
    specialty: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const Service = mongoose.model("Service", ServiceSchema);

export default Service;
