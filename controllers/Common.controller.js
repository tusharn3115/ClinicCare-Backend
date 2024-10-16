import { sendOtpEmailCommon } from "../handlers/Common.handler.js";
import Admin from "../models/Admin.model.js";

export const requestPasswordResetOtpApi = async (req, res) => {
  const { email } = req.body;

  try {
    const admin = await Admin.findOne({ email });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found with this email.",
      });
    }

    const now = new Date();
    const timeRemaining = admin.expiredOtpAt - now;

    if (timeRemaining > 0) {
      const minutesRemaining = Math.ceil(timeRemaining / (60 * 1000));
      return res.status(400).json({
        success: false,
        message: `OTP was recently sent. Please wait ${minutesRemaining} minute(s) before requesting a new OTP.`,
      });
    }
    admin.generateOtp();
    await admin.save();

    await sendOtpEmailCommon(admin, "forget-password");

    return res.status(200).json({
      success: true,
      email: admin.email,
      message: "OTP has been sent to your email for password reset.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};

export const resetPasswordApi = async (req, res) => {
  const { email, otp, password } = req.body;

  try {
    const admin = await Admin.findOne({ email });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found with this email.",
      });
    }

    const now = new Date();
    if (admin.expiredOtpAt && now >= admin.expiredOtpAt) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    if (!admin.verifyOtp(otp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP.",
      });
    }

    const isSamePassword = await admin.comparePassword(password);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from the old password.",
      });
    }

    admin.password = password;
    admin.otp = null;
    admin.expiredOtpAt = null;
    await admin.save();
    sendOtpEmailCommon(admin, "reset-password-success");
    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully.",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};
