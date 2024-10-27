import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    mobile: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    isSuperAdmin: {
      type: Boolean,
      default: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    permission: {
      type: String,
      enum: ["all", "read", "update", "create", "delete"],
      default: "read",
    },
    tokenVersion: { type: Number, default: 0 },
    activeDevice: { type: Number, default: 0 },
    activeDeviceExpiresAt: { type: Date },
    lastActiveAt: {
      type: Date,
      default: null,
    },
    otp: {
      type: String,
      default: null,
    },
    expiredOtpAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Middleware to hash the password before saving
adminSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Method to compare password
adminSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to generate OTP
adminSchema.methods.generateOtp = function () {
  this.otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.expiredOtpAt = new Date(Date.now() + 15 * 60 * 1000);
};

// Method to verify OTP
adminSchema.methods.verifyOtp = function (otp) {
  const now = new Date();
  return otp === this.otp && now < this.expiredOtpAt;
};

// Middleware to check and reset activeDevice
adminSchema.methods.checkActiveDevice = function () {
  const now = new Date();
  if (this.activeDeviceExpiresAt && now > this.activeDeviceExpiresAt) {
    this.activeDevice = 0; // Set activeDevice to 0 if the expiry time has passed
    this.activeDeviceExpiresAt = null; // Reset the expiration date
  }
};

// Export the Admin model
const Admin = mongoose.model("Admin", adminSchema);
export default Admin;
