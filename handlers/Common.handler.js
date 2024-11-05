import { adminLoginOtpSendTemplate, forgotPasswordOtpTemplate, loginOtpTemplate, passwordChangeConfirmationTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";
import { v2 as cloudinary } from "cloudinary";
const getPublicIdFromUrl = (url) => {
  const urlParts = url.split("/");
  return urlParts
    .slice(7)
    .join("/")
    .replace(/\.\w+$/, "");
};
// create admin account
export const sendOtpEmailCommon = async (admin, type) => {
  if (type == "forget-password") {
    const emailContent = forgotPasswordOtpTemplate(admin.otp, admin.email);
    await sendEmail(admin.email, "Forget Password OTP - Clinic Care", emailContent);
  } else if (type == "reset-password-success") {
    const emailContent = passwordChangeConfirmationTemplate(admin.email);
    await sendEmail(admin.email, "Password Changed Successfully - Clinic Care", emailContent);
  } else if (type == "login-otp") {
    const emailContent = loginOtpTemplate(admin.otp, admin.email);
    await sendEmail(admin.email, "Your OTP for Login to Clinic Care Account", emailContent);
  } else {
    const emailContent = adminLoginOtpSendTemplate(admin.otp, admin.email);
    await sendEmail(admin.email, "Admin Verification OTP - Clinic Care", emailContent);
  }
};

export const deleteImages = async (photos) => {
  for (const photoUrl of photos) {
    const publicId = getPublicIdFromUrl(photoUrl);
    console.log(publicId);
    const deleteResponse = await cloudinary.v2.uploader.destroy(publicId, { resource_type: "image" });
    if (deleteResponse.result !== "ok") {
      throw new Error("Error deleting photo from Cloudinary.");
    }
  }
};
