import mongoose from "mongoose";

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
    paymentResponse: {
      type: Object,
      default: {},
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
    platformFee: {
      type: Number,
      default: 0,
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
    timestamp: {
      type: Date,
      default: Date.now,
    },
    paymentInfo: [
      {
        status: {
          type: String,
          enum: ["initiated", "pending", "completed", "failed"],
          default: "initiated",
        },
        date: Date,
        referenceId: String,
        message: String,
      },
    ],
    paymentMethod: [
      {
        method: {
          type: String,
          enum: ["PhonePe"],
          default: "PhonePe",
        },
        details: {
          upiId: String,
          mobile: String,
        },
      },
    ],
    fees: {
      serviceFee: {
        type: Number,
        required: true,
      },
      otherFees: {
        type: Number,
        default: 0,
      },
    },
  },
  { timestamps: true }
);

const Transaction = mongoose.model("Transaction", transactionSchema);

export default Transaction;
