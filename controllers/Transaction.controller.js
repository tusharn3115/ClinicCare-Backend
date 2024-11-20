import User from "../models/User.model.js";
import Appointment from "../models/Appointment.model.js";
import AppointmentTemp from "../models/AppointmentTemp.model.js";
import Transaction from "../models/Transaction.model.js";
import Patient from "../models/Patient.model.js";
import crypto from "crypto";
import axios from "axios";
// Youtube video=> https://www.youtube.com/watch?v=FNOKvGiFKR0
import { sendEmail } from "../utils/SendEmail.js";
import { appointmentConfirmationTemplate, transactionFailedTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import Clinic from "../models/Clinic.model.js";
import Doctor from "../models/Doctor.model.js";


export const createPaymentApi = async (req, res) => {
  let saltKey = process.env.PHONE_PAY_SALT_KEY;
  let merchant_id = process.env.PHONE_PAY_MERCHANT_ID;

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
    let backendUrl = process.env.BACKEND_URL;
    // creating phonePay payment
    const dataPayload = {
      merchantId: merchant_id,
      merchantTransactionId: transactionId,
      name: user.name,
      email: user.email,
      amount: moneyAmount,
      redirectUrl: `${backendUrl}/api/v1/transaction/verify-payment/${transactionId}/${appointmentId}`,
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
    const saltKey = process.env.PHONE_PAY_SALT_KEY;
    const merchant_id = process.env.PHONE_PAY_MERCHANT_ID;
    const { merchantTransactionId, appointmentId } = req.params;

    if (!merchantTransactionId) {
      return res.status(400).json({ status: false, error: "Missing Merchant Transaction Id" });
    }

    // Check if transaction has already been processed
    const existingTransaction = await Transaction.findOne({ txnId: merchantTransactionId });
    if (existingTransaction) {
      return res.status(400).json({ status: false, message: "Transaction already processed" });
    }

    const keyIndex = 1;
    const string = `/pg/v1/status/${merchant_id}/${merchantTransactionId}` + saltKey;
    const sha256 = crypto.createHash("sha256").update(string).digest("hex");
    const checkSum = sha256 + "###" + keyIndex;
    const frontendUrl = process.env.FRONTEND_URL_MAIN;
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

    // Make API call to verify the payment status
    const response = await axios(option);

    // Fetch the temporary appointment
    const tempAppointment = await AppointmentTemp.findById(appointmentId);
    if (!tempAppointment) {
      return res.status(404).json({ status: false, message: "Temporary appointment not found" });
    }

    // Calculate missing fields
    const serviceFee = tempAppointment.service.platformFee;
    const totalAmount = tempAppointment.service.fees + serviceFee;
    const userId = tempAppointment.userId;
    const patientId = tempAppointment.patientId || userId;
    const appointmentDate = tempAppointment.appointmentDate; // e.g., "2024-11-14"
    const clinicId = tempAppointment.clinicId;
    const userData = await User.findById(userId);

    // Find existing appointments for the same date and clinic
    const existingAppointments = await Appointment.find({
      clinicId,
      appointmentDate, // Filter by appointmentDate (e.g., "2024-11-14")
    });

    // Calculate appointment number based on existing appointments
    const appointmentNumber = existingAppointments.length + 1;

    const transactionData = {
      userId,
      patientId,
      appointmentId: tempAppointment._id,
      appointmentNumber,
      txnId: merchantTransactionId,
      amount: response.data.data.amount,
      totalAmount,
      platformFee: tempAppointment.service.platformFee,
      methodRes: response.data,
      paymentMethod: response.data.data.paymentInstrument ? response.data.data.paymentInstrument.type : "unknown",
      fees: {
        serviceFee,
        otherFees: tempAppointment.service.otherFees || 0,
      },
    };

    if (response.data.success) {
      // If payment successful, create new appointment and save data
      const appointment = new Appointment({
        ...tempAppointment.toObject(),
        paymentStatus: "completed",
        appointmentNumber, // Store the generated appointment number in the appointment
      });
      await appointment.save();

      transactionData.paymentInfo = [
        {
          status: response.data.data.state.toLowerCase(),
          date: new Date(),
          referenceId: response.data.data.transactionId,
          message: response.data.message,
        },
      ];

      const transaction = await new Transaction(transactionData).save();
      const doctorData = await Doctor.findById(tempAppointment.doctorId);

      // Modify Patient creation to include transactionId reference
      const patient = new Patient({
        userId,
        appointmentId: appointment._id,
        transactionId: transaction._id, // Store the transaction reference
      });
      await patient.save();

      // Fetch clinic details and send email
      const clinicData = await Clinic.findById(clinicId);
      const emailContent = appointmentConfirmationTemplate(tempAppointment, userData.name, appointmentNumber, clinicData, doctorData._id, doctorData.name, merchantTransactionId);
      await sendEmail(userData.email, "Appointment Booked - Clinic Care", emailContent);
      // Clean up temporary appointment
      await AppointmentTemp.findByIdAndDelete(appointmentId);
      // Redirect to success URL
      const successUrl = `${frontendUrl}/user/payment-status-success/${merchantTransactionId}`;
      return res.redirect(successUrl);
    } else {
      // If payment failed, save failed transaction details
      transactionData.paymentInfo = [
        {
          status: "failed",
          date: new Date(),
          referenceId: merchantTransactionId,
          message: response.data.message || "Payment failed",
        },
      ];

      const transaction = await new Transaction(transactionData).save();

      // Modify Patient creation to include transactionId reference for failed payment
      const patient = new Patient({
        userId,
        appointmentId: tempAppointment._id,
        transactionId: transaction._id, // Store the transaction reference
      });
      await patient.save();

      // Fetch doctor data and send failure email
      let doctorData = await Doctor.findById(tempAppointment.doctorId);

      const emailContent = transactionFailedTemplate(tempAppointment, userData.name, doctorData.name, merchantTransactionId);
      await sendEmail(userData.email, "Appointment Failed - Clinic Care", emailContent);
      await AppointmentTemp.findByIdAndDelete(appointmentId);

      // Redirect to failure URL
      const failureUrl = `${frontendUrl}/user/payment-status-failed/${merchantTransactionId}`;
      return res.redirect(failureUrl);
    }
  } catch (error) {
    console.log("Error in verifyPaymentApi:", error);
    return res.status(500).json({ status: false, message: error.message });
  }
};
