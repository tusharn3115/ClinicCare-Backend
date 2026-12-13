import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    dob: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
      required: true,
    },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },
    address: {
      type: String,
    },
    city: {
      type: String,
    },
    state: {
      type: String,
    },
    country: {
      type: String,
    },
    pincode: {
      type: String,
      required: true,
    },
    mobile: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    status: {
      type: Boolean,
      default: true,
    },
    password: {
      type: String,
      required: true,
    },
    profileUrl: {
      type: String,
    },
    otp: {
      type: String,
    },
    expiredOtpAt: {
      type: Date,
    },
    tokenVersion: { type: Number, default: 0 },
    lastActiveAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.generateHashPassword = async function () {
  const saltRounds = 10;
  this.password = await bcrypt.hash(this.password, saltRounds);
};

userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }
  await this.generateHashPassword();
  next();
});

userSchema.methods.generateVerificationToken = function () {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, { expiresIn: "1h" });
};

userSchema.methods.generateOtp = function () {
  this.otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.expiredOtpAt = new Date(Date.now() + 15 * 60 * 1000);
};

userSchema.methods.verifyOtp = function (otp) {
  const now = new Date();
  return this.otp === otp && now < this.expiredOtpAt;
};

const User = mongoose.model("User", userSchema);

export default User;
