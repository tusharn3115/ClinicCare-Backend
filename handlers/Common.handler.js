import { adminLoginOtpSendTemplate, forgotPasswordOtpTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";

// create admin account
export const sendOtpEmailCommon = async (admin,type) => {
    if(type=="forget-password"){
        const emailContent = forgotPasswordOtpTemplate(admin.otp, admin.email);
        await sendEmail(admin.email, "Forget Password OTP - Clinic Care", emailContent);

    }else{
        const emailContent = adminLoginOtpSendTemplate(admin.otp, admin.email);
        await sendEmail(admin.email, "Admin Verification OTP - Clinic Care", emailContent);
 
    }
};