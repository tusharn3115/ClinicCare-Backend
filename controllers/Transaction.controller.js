import { handleOtpGenerationAdmin, handleVerifiedAdmin, sendAdminCreateEmail, sendOtpEmailToDoctor } from "../handlers/Admin.handler.js";
import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import User from "../models/User.model.js";
import Clinic from "../models/Clinic.model.js";
import Service from "../models/Services.model.js";
import Appointment from "../models/Appointment.model.js";
import AppointmentTemp from "../models/AppointmentTemp.model.js";
import crypto from "crypto";
import axios from "axios";
// Youtube video=> https://www.youtube.com/watch?v=FNOKvGiFKR0
export const createPaymentApi = async (req, res) => {
  let saltKey = "96434309-7796-489d-8924-ab56988a6076";
  let merchant_id = "PGTESTPAYUAT86";

  const { MUID, transactionId, appointmentId } = req.body;

  // Ensure all required fields are provided
  if (!MUID || !transactionId || !appointmentId) {
    return res.status(400).json({ status: false, error: "Missing required fields" });
  }

  try {
    const appointment = await AppointmentTemp.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ status: false, error: "Appointment not found" });
    }

    const user = await User.findById(req.user._id).select("name email mobile");
    if (!user) {
      return res.status(404).json({ status: false, error: "User not found" });
    }
    let moneyAmount = (appointment.service.fees + appointment.service.platformFee) * 100;
    let backendUrl = "https://cliniccare.surajsingh.online";
    // creating phonePay payment
    const dataPayload = {
      merchantId: merchant_id,
      merchantTransactionId: transactionId,
      name: user.name,
      email: user.email,
      amount: moneyAmount,
      redirectUrl: `https://cliniccare.surajsingh.online/api/v1/transaction/verify-payment/${transactionId}`, // Success URL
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

    // const prod_URL="https://api.phonepe.com/apis/hermes/pg/v1/pay"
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

    await axios(option)
      .then((response) => {
        res.json({ status: true, data: response.data });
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
    return res.status(500).json({ status: false, error: "An error occurred while fetching available time slots" });
  }
};

export const verifyPaymentApi = async (req, res) => {
  try {
    let saltKey = "96434309-7796-489d-8924-ab56988a6076";
    let merchant_id = "PGTESTPAYUAT86";
    // docs url=>    // https://developer.phonepe.com/v1/reference/check-status-api-1/
    const { merchantTransactionId } = req.params;

    if (!merchantTransactionId) {
      return res.status(400).json({ status: false, error: "Missing Merchant TransactionId Id" });
    }
    const keyIndex = 1;
    const string = `/pg/v1/status/${merchant_id}/${merchantTransactionId}` + saltKey;
    const sha256 = crypto.createHash("sha256").update(string).digest("hex");
    const checkSum = sha256 + "###" + keyIndex;

    const prod_URL_VERIFY = process.env.PHONE_PAY_PROD_URL_VERIFY;
    const prod_URL = `https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/status/${merchant_id}/${merchantTransactionId}`;
    const option = {
      method: "get",
      url: prod_URL,
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "X-VERIFY": checkSum,
        "X-MERCHANT-ID": merchant_id,
      },
    };

    await axios(option)
      .then((response) => {
        if (response.data.success) {
          const url = `https://clinic-care-three.vercel.app/user/payment-status-success/${merchantTransactionId}`;
          return res.redirect(url);
        } else {
          const url = `https://clinic-care-three.vercel.app/user/payment-status-failed/${merchantTransactionId}`;
          return res.redirect(url);
        }
      })
      .catch((error) => {
        console.log(error);
        return res.status(500).json({
          status: false,
          message: error.message,
        });
      });
  } catch (error) {}
};
