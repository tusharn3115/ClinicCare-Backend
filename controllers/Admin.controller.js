// const { sendEmail } = require("../../utils/EmailService.js");
// await sendEmail(user.email, "Account Verification", emailContent);

import Admin from "../models/Admin.model.js";
import { adminLoginOtpSendTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";

export const createAdminAccountApi = async (req, res) => {
  const { name, email, mobile, password, permission } = req.body;

  try {
    const existingAdmin = await Admin.findOne({ $or: [{ email }, { mobile }] });

    if (existingAdmin) {
      if (existingAdmin.isVerified) {
        return res.status(400).json({
          success: false,
          message: "Admin with this email or mobile number already exists and is verified.",
        });
      } else {
        existingAdmin.generateOtp();
        await existingAdmin.save();

        const emailContent = adminLoginOtpSendTemplate(existingAdmin.otp, existingAdmin.email);
        await sendEmail(existingAdmin.email, "Admin Verification OTP - Clinic Care", emailContent);

        return res.status(200).json({
          message: "Admin account already exists but is not verified. A new OTP has been sent.",
          success: true,
        });
      }
    }

    // If no existing admin, create a new admin account
    const newAdmin = new Admin({
      name,
      email,
      mobile,
      password,
      permission,
    });

    newAdmin.generateOtp();
    await newAdmin.save();

    const emailContent = adminLoginOtpSendTemplate(newAdmin.otp, newAdmin.email);
    await sendEmail(newAdmin.email, "Admin Verification OTP - Clinic Care", emailContent);

    return res.status(201).json({
      message: "Admin account created successfully. OTP sent to email.",
      success: true,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error.", error: error.message });
  }
};