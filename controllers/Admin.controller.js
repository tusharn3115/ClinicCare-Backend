// const { sendEmail } = require("../../utils/EmailService.js");
// await sendEmail(user.email, "Account Verification", emailContent);

import { handleOtpGenerationAdmin, handleVerifiedAdmin } from "../handlers/Admin.handler.js";
import Admin from "../models/Admin.model.js";

// create admin account api
export const createAdminAccountApi = async (req, res) => {
  const { name, email, mobile, password, permission } = req.body;

  try {
    const existingAdmin = await Admin.findOne({ $or: [{ email }, { mobile }] });

    if (existingAdmin) {
      if (existingAdmin.isVerified) {
        return handleVerifiedAdmin(res);
      } else {
        return handleOtpGenerationAdmin(existingAdmin, res, true);
      }
    }

    const newAdmin = new Admin({
      name,
      email,
      mobile,
      password,
      permission,
    });

    return handleOtpGenerationAdmin(newAdmin, res);
  } catch (error) {
    return res.status(500).json({ email: newAdmin.email, success: false, message: "Server error.", error: error.message });
  }
};

// verified otp of admin account creating
export const verifyAdminAccountOtpApi = async (req, res) => {
  const { email, otp } = req.body;

  try {
    const admin = await Admin.findOne({ email });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found.",
      });
    }

    if (admin.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Admin is already verified.",
      });
    }

    const now = new Date();
    if (now > admin.expiredOtpAt) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP.",
      });
    }

    if (admin.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again.",
      });
    }

    if (admin.permission == "all") {
      admin.isSuperAdmin = true;
    }
    admin.isVerified = true;
    admin.otp = null;
    admin.expiredOtpAt = null;

    await admin.save();

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully. Admin account is now verified.",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error.", error: error.message });
  }
};
