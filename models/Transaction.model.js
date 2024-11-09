import mongoose from "mongoose";

const { Schema } = mongoose;

const transactionSchema = new mongoose.Schema(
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
    amount: {
      type: Number,
      required: true,
    },
    totalAmount: {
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
      required: true, // Include platform fee
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    methodRes: {
      type: Object,
      required: true, // Store all PhonePe response data here
    },
    paymentMethod: {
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

const Transaction = mongoose.model("Transaction", transactionSchema);

export default Transaction;
