import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
    },
    mobile: {
      type: String,
      unique: true,
      trim: true,
      index: true,
    },

    password: {
      type: String,
    },
    degree: {
      type: String,
    },
    licenseNumber: {
      type: String,
      unique: true,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },
    applicationStatus: {
      type: String,
      enum: ["pending", "submitted", "rejected", "completed", "banned"],
      default: "pending",
    },
    adminMessage: { type: String, default: "success" },
    lastActiveAt: {
      type: Date,
      default: null,
    },
    dob: {
      type: Date,
    },
    specialization: {
      type: String,
    },
    status: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    profileUrl: {
      type: String,
    },
    experience: {
      type: Number,
    },
    highlights: {
      type: [String],
    },
    hobbies: {
      type: [String],
    },
    likes: {
      type: String,
    },
    signatureUrl: {
      type: String,
    },
    licenseUrl: {
      type: String,
    },
    degreeUrl: {
      type: String,
    },
    newAccountState: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create a model from the schema
const Doctor = mongoose.model("Doctor", doctorSchema);

export default Doctor;
