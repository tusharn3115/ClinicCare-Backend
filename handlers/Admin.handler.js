import { adminLoginOtpSendTemplate, doctorAccountCreateTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";

// create admin account
export const sendOtpEmail = async (admin) => {
  const emailContent = adminLoginOtpSendTemplate(admin.otp, admin.email);
  await sendEmail(admin.email, "Admin Verification OTP - Clinic Care", emailContent);
};

export const handleOtpGenerationAdmin = async (admin, res, isExistingAdmin = false) => {
  admin.generateOtp();
  await admin.save();
  await sendOtpEmail(admin);

  if (isExistingAdmin) {
    return res.status(200).json({
      message: "Admin account already exists but is not verified. A new OTP has been sent.",
      success: true,
      email: admin.email,
    });
  } else {
    return res.status(201).json({
      message: "Admin account created successfully. OTP sent to email.",
      success: true,
      email: admin.email,
    });
  }
};

export const handleVerifiedAdmin = (res) => {
  return res.status(400).json({
    success: false,
    message: "Admin with this email or mobile number already exists and is verified.",
  });
};


export const sendOtpEmailToDoctor = async (doctor,password) => {
  const emailContent = doctorAccountCreateTemplate(doctor.name, doctor.email,password);
  await sendEmail(doctor.email, "Your clinicCare Account Credentials - Clinic Care", emailContent);
};




export const sendOtpEmailForDoctorAccountCompleted = async (admin) => {
  const emailContent = adminLoginOtpSendTemplate(admin.otp, admin.email);
  await sendEmail(admin.email, "Admin Verification OTP - Clinic Care", emailContent);
};