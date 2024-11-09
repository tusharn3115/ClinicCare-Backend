import mongoose from "mongoose";

const { Schema } = mongoose;

const patientSchema = new mongoose.Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      index: true,
    },
    transactionId: {
      type: Schema.Types.ObjectId,  // Reference to the Transaction schema
      ref: "Transaction",  // Link to the Transaction model
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

const Patient = mongoose.model("Patient", patientSchema);

export default Patient;
