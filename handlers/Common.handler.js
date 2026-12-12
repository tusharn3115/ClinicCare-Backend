import User from "../models/User.model.js";
import Doctor from "../models/Doctor.model.js";
import { adminLoginOtpSendTemplate, forgotPasswordOtpTemplate, loginOtpTemplate, passwordChangeConfirmationTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";
import { getCloudinary } from "../utils/Cloudinary.js";

const getPublicIdFromUrl = (url) => {
  const urlParts = url.split("/");
  return urlParts
    .slice(7)
    .join("/")
    .replace(/\.\w+$/, "");
};
import axios from "axios";
import crypto from "crypto";
import { sendPaymentUrlTemplate } from "../utils/EmailTemplate/TreatmentCompleteTheme.js";
import Clinic from "../models/Clinic.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import Transaction from "../models/Transaction.model.js";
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

    const deleteResponse = await getCloudinary().uploader.destroy(publicId, { resource_type: "image" });
    if (deleteResponse.result !== "ok") {
      throw new Error("Error deleting photo from Cloudinary.");
    }
  }
};

export const createPaymentSendApi = async (res, appointment, platformFee) => {
  let saltKey = process.env.PHONE_PAY_SALT_KEY;
  let merchant_id = process.env.PHONE_PAY_MERCHANT_ID;

  const transactionId = `T${new Date().getTime()}`;
  const appointmentId = appointment._id;
  // Ensure all required fields are provided
  if (!transactionId || !appointmentId) {
    return res.status(400).json({ status: false, error: "Missing required fields" });
  }

  try {
    const user = await User.findById(appointment.userId).select("name email mobile");
    if (!user) {
      return res.status(404).json({ status: false, error: "User not found" });
    }

    let moneyAmount = (appointment.service.fees + platformFee) * 100;
    let backendUrl = process.env.BACKEND_URL;

    // Creating PhonePe payment
    const dataPayload = {
      merchantId: merchant_id,
      merchantTransactionId: transactionId,
      name: user.name,
      email: user.email,
      amount: moneyAmount,
      redirectUrl: `${backendUrl}/api/v1/transaction/verify-payment-completed/${transactionId}/${appointmentId}`,
      redirectMode: "POST",
      mobileNumber: user.mobile,
      paymentInstrument: {
        type: "PAY_PAGE",
      },
    };

    const keyIndex = 1;
    const payload = JSON.stringify(dataPayload);
    const payloadMain = Buffer.from(payload).toString("base64");
    const string = payloadMain + "/pg/v1/pay" + saltKey;
    const sha256 = crypto.createHash("sha256").update(string).digest("hex");
    const checkSum = sha256 + "###" + keyIndex;

    // PhonePe payment URL (sandbox or production)
    const prod_URL = "https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/pay";
    const option = {
      method: "POST",
      url: prod_URL,
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "X-VERIFY": checkSum,
      },
      data: {
        request: payloadMain,
      },
    };

    // Make the payment request
    await axios(option)
      .then(async (response) => {
        const paymentUrl = response.data.data.instrumentResponse.redirectInfo.url;

        const doctor = await Doctor.findById(appointment.doctorId);
        const clinicData = await Clinic.findById(appointment.clinicId);
        const emailData = {
          treatment: {
            userId: user,
          },
          AppData: {
            doctorId: doctor,
            appointmentDate: appointment.appointmentDate,
            appointmentTime: appointment.appointmentTime,
            appointmentNumber: appointment.appointmentNumber,
            service: {
              treatmentName: appointment.service.treatmentName,
              specialty: appointment.service.specialty,
              fees: appointment.service.fees,
              platformFee: platformFee,
            },
            clinicName: clinicData.name,
          },
          paymentUrl: paymentUrl,
        };

        let emailTemplateTheme = sendPaymentUrlTemplate(emailData);
        await sendEmail(user.email, "Pay For Appointment Fees", emailTemplateTheme);

        res.json({
          status: true,
          message: "Payment URL generated successfully",
          paymentUrl,
          transactionId,
          appointmentId,
        });
      })
      .catch((error) => {
        console.log(error);
        return res.status(500).json({
          status: false,
          message: error.message,
        });
      });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, error: "An error occurred while initiating the payment" });
  }
};

