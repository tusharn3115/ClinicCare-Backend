import mongoose from "mongoose";

const { Schema } = mongoose;

const refundSchema = new mongoose.Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
    },
    refundAmount: {
      type: Number,
      required: true,
    },
    originalAmount: {
      type: Number,
      required: true,
    },
    txnId: {
      type: String,
      unique: true,
      required: true,
    },
    platformFee: {
      type: Number,
      required: true, // Refund platform fee
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    methodRes: {
      type: Object,
      required: true, // Store the response data for the refund transaction (e.g., PhonePe response)
    },
    refundMethod: {
      type: String,
      enum: ["UPI", "CARD", "NETBANKING", "PhonePe"],
      default: "PhonePe",
    },
    fees: {
      serviceFee: {
        type: Number,
        required: true,
      },
    },
  },
  { timestamps: true }
);

const Refund = mongoose.model("Refund", refundSchema);

export default Refund;
