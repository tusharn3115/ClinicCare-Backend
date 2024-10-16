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
