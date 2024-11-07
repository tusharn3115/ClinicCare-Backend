  import mongoose from "mongoose";
  import bcrypt from "bcryptjs"; // Make sure to import bcrypt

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


      },
      password: {
        type: String,
      },
      degree: {
        type: String,
      },
      licenseNumber: {
        type: String,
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
      otp: {
        type: String,
      },
      expiredOtpAt: {
        type: Date,
      },
      tokenVersion: {
        type: Number,
        default: 0,
      },
    },
    {
      timestamps: true,
    }
  );


  doctorSchema.methods.generateOtp = function () {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    this.otp = otp;
    this.expiredOtpAt = new Date(Date.now() + 15 * 60 * 1000);
  };

  // Verify OTP
  doctorSchema.methods.verifyOtp = function (otp) {
    return this.otp === otp;
  };

  // Compare Password
  doctorSchema.methods.comparePassword = async function (candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
  };

  // Hash Password before saving
  doctorSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
  });

  // Create a model from the schema
  const Doctor = mongoose.model("Doctor", doctorSchema);

  export default Doctor;
