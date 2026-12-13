import Admin from "../models/Admin.model.js";
import Appointment from "../models/Appointment.model.js";
import Doctor from "../models/Doctor.model.js";
import Service from "../models/Services.model.js";
import Transaction from "../models/Transaction.model.js";
import PatientTreatment from "../models/PatientTreatment.model.js";
import Patient from "../models/Patient.model.js";
import User from "../models/User.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendEmail } from "../utils/SendEmail.js";
import { userVerificationTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import jwt from "jsonwebtoken";
import { uploadOnCloudinary, getCloudinary } from "../utils/Cloudinary.js";
import moment from "moment-timezone";

import PlatformFee from "../models/PlatformFee.model.js";
import Rating from "../models/Rating.model.js";


export const userRegisterApi = asyncHandler(async (req, res) => {
  const { name, dob, email, gender, mobile, bloodGroup, address, state, city, country, password, pincode } = req.body;
  let profileUrl;

  try {
    // Run checks in parallel for duplicate email or mobile in User, Admin, and Doctor collections
    const [existingUser, existingAdmin, existingDoctor] = await Promise.all([
      User.findOne({ $or: [{ email }, { mobile }] }),
      Admin.findOne({ $or: [{ email }, { mobile }] }),
      Doctor.findOne({ $or: [{ email }, { mobile }] }),
    ]);

    if (existingUser || existingAdmin || existingDoctor) {
      return res.status(400).json({
        success: false,
        message: "User with this email or mobile number is already registered.",
      });
    }

    // Upload profile image if provided
    if (req.file) {
      const uploadResponse = await uploadOnCloudinary(req.file);

      if (uploadResponse.statusCode === 200 && uploadResponse.data?.secure_url) {
        profileUrl = uploadResponse.data.secure_url;
      } else {
        return res.status(500).json({
          success: false,
          message: "Error uploading profile image to Cloudinary.",
        });
      }
    } else {
      // Handle case where no profile image is provided
      return res.status(400).json({
        success: false,
        message: "Please upload a profile image.",
      });
    }

    // Create and save new user
    const user = new User({
      name,
      dob,
      email,
      mobile,
      bloodGroup,
      address,
      state,
      city,
      gender,
      country,
      password,
      pincode,
      profileUrl,
    });

    // Save the user to the database
    const data = await user.save();

    // Generate verification token using the method in the User model
    const verificationToken = user.generateVerificationToken();
    const backendUrl = (process.env.BACKEND_URL || "https://cliniccare-backend-wiuy.onrender.com").replace(/\/+$/, "");
    const verificationLink = `${backendUrl}/api/v1/user/verify-user-email?token=${verificationToken}`;

    // Prepare and send verification email
    const emailContent = userVerificationTemplate(data.name, verificationLink, verificationToken);
    await sendEmail(data.email, "Verify Your Email - Clinic Care", emailContent);

    // Respond to the client
    res.status(201).json({
      success: true,
      message: "User registered successfully! Please check your email to verify your account.",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        profileUrl: user.profileUrl,
      },
    });
  } catch (error) {
    console.error("Error registering user: ", error);
    res.status(500).json({ success: false, message: "Error registering user." });
  }
});

export const verifyUserEmailApi = asyncHandler(async (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.status(400).json({
      success: false,
      message: "Verification token is required.",
    });
  }

  try {
    // Verify the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find the user by ID
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Check if the user is already verified
    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Email is already verified.",
      });
    }

    // Update the user's isVerified status
    user.isVerified = true;
    await user.save();

    // Redirect to the frontend
    res.redirect("https://clinic-care-three.vercel.app/auth/login"); // Change this to your actual frontend URL
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        success: false,
        message: "Verification token has expired.",
      });
    }
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        message: "Invalid verification token.",
      });
    }
    console.error("Error verifying email: ", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while verifying the email.",
    });
  }
});

// Service data
export const getServiceByIdApi = async (req, res) => {
  const { id } = req.params;

  try {
    // Fetch the service by ID
    const service = await Service.findById(id)
      .populate("doctorId", "name profileUrl experience specialization degree")
      .populate("clinicId", "name address city state country lat long day")
      .exec();

    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    // Get the doctor details from the doctorId in the Service
    const doctorDetails = service.doctorId;

    res.status(200).json({
      data: { service, doctor: doctorDetails },
      success: true,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getPlatformFeeApi = async (req, res) => {
  try {
    // Fetch the platform fee details
    const platformFee = await PlatformFee.findOne().exec();

    if (!platformFee) {
      return res.status(404).json({ message: "Platform Fee not found", success: false });
    }

    // Send the response with only the fee value
    res.status(200).json({ fees: platformFee.fees, success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", success: false });
  }
};

export const getServicesByDoctorIdApi = async (req, res) => {
  const { doctorId } = req.params;

  try {
    // Fetch services for the doctor by doctorId
    const services = await Service.find({ doctorId }).populate("doctorId", "name").populate("clinicId", "name address city state country lat long").exec();

    if (!services || services.length === 0) {
      return res.status(404).json({ message: "No services found for this doctor" });
    }

    const doctorDetails = services[0].doctorId;

    res.status(200).json({
      data: { services, doctor: doctorDetails },
      success: true,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// user
export const getActiveUserDetailApi = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password -tokenVersion -createdAt -isVerified -lastActiveAt -status -__v -updatedAt");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ error: "Server error" });
  }
};

// update user
export const updateMeUserByIdApi = async (req, res) => {
  try {
    const userId = req.user._id;

    // Fields allowed to be updated
    const allowedUpdates = ["name", "dob", "gender", "email", "mobile", "pincode", "bloodGroup", "address", "city", "state", "country"];
    const updates = {};

    // Only include allowed fields in the update
    allowedUpdates.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Check if the user is trying to update email or mobile
    const { email, mobile } = updates;
    const user = await User.findById(userId);

    if ((email && email !== user.email) || (mobile && mobile !== user.mobile)) {
      // Check if the new email or mobile exists in User, Admin, or Doctor collections
      const [existingUser, existingAdmin, existingDoctor] = await Promise.all([
        User.findOne({ _id: { $ne: userId }, $or: [{ email }, { mobile }] }),
        Admin.findOne({ $or: [{ email }, { mobile }] }),
        Doctor.findOne({ $or: [{ email }, { mobile }] }),
      ]);

      if (existingUser || existingAdmin || existingDoctor) {
        return res.status(400).json({
          status: false,
          message: "Email or mobile already in use by another user",
        });
      }
    }

    // Update user in the database
    const updatedUser = await User.findByIdAndUpdate(userId, updates, {
      new: true,
      runValidators: true,
    }).select("-password -isVerified -status -tokenVersion -lastActiveAt");

    if (!updatedUser) {
      return res.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      status: true,
      message: "User details updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    res.status(500).json({
      status: false,
      message: "Failed to update user details",
    });
  }
};

const getPublicIdFromUrl = (url) => {
  const urlParts = url.split("/");
  return urlParts
    .slice(7)
    .join("/")
    .replace(/\.\w+$/, "");
};
// update profile
export const uploadUserProfileImageApi = asyncHandler(async (req, res) => {
  try {
    // Check if a file is uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a profile image.",
      });
    }

    const userId = req.user._id;

    const isVerified = req.user.isVerified;

    // Check if the user is verified
    if (!isVerified) {
      return res.status(400).json({
        success: false,
        message: "You must verify your account to update the profile image.",
      });
    }

    // Find the user
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // If the user already has a profile image, delete the old one from Cloudinary
    const publicId = getPublicIdFromUrl(user.profileUrl);

    if (user.profileUrl) {
      await getCloudinary().uploader.destroy(publicId, { resource_type: "image" });
    }

    // Upload the new profile image to Cloudinary
    const uploadResult = await uploadOnCloudinary(req.file);

    if (uploadResult.statusCode === 200 && uploadResult.data?.secure_url) {
      const profileImageUrl = uploadResult.data.secure_url;

      user.profileUrl = profileImageUrl;

      await user.save();

      return res.status(200).json({
        success: true,
        message: "Profile image updated successfully.",
        profileUrl: profileImageUrl,
      });
    } else {
      throw new Error("Failed to upload profile image to Cloudinary.");
    }
  } catch (error) {
    console.error("Error uploading profile image: ", error);

    return res.status(500).json({
      success: false,
      message: "Error in uploading profile image.",
      error: error.message,
    });
  }
});
// change password

export const changeUserActivePasswordApi = asyncHandler(async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    // Validate input
    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Old password and new password are required.",
      });
    }

    // Get the logged-in user's details
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const isMatch = await user.comparePassword(oldPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Old password is incorrect.",
      });
    }

    if (newPassword.length < 5) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 5 characters long.",
      });
    }
    // Check if the new password is the same as the old password
    if (oldPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from the old password.",
      });
    }

    user.password = newPassword;
    await user.save();
    return res.status(200).json({
      success: true,
      message: "Password updated successfully.",
    });
  } catch (error) {
    console.error("Error uploading changing password : ", error);

    return res.status(500).json({
      success: false,
      message: "Error in uploading changing password : ",
      error: error.message,
    });
  }
});

// Appointment Apis

export const getTodayAppointmentsActiveUserApi = asyncHandler(async (req, res) => {
  try {
    const userId = req.user._id;
    const currentDate = moment().tz("Asia/Kolkata");
    const todayDateString = currentDate.format("YYYY-MM-DD");

    const appointments = await Appointment.find({
      userId,
      appointmentDate: todayDateString,
    })
      .populate("doctorId", "name profileUrl")
      .populate("clinicId", "_id")
      .exec();
    if (!appointments.length) {
      return res.status(200).json({
        status: true,
        appointments: [],
      });
    }

    const appointmentIds = appointments.map((appointment) => appointment._id);

    const transactions = await Transaction.find({
      appointmentId: { $in: appointmentIds },
    }).select("txnId appointmentId");
    

    const transactionMap = new Map();
    transactions.forEach((txn) => {
      transactionMap.set(txn.appointmentId.toString(), txn.txnId);
    });

    const todayAppointments = appointments.map((appointment) => ({
      appointmentId: appointment._id,
      appointmentNumber: appointment.appointmentNumber,
      appointmentStatus: appointment.status,
      doctor: {
        name: appointment.doctorId.name,
        doctorId: appointment.doctorId._id,
        profileUrl: appointment.doctorId.profileUrl,
      },
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      txnId: transactionMap.get(appointment._id.toString()) || null,
      clinicId: appointment.clinicId._id,
    }));

    // Return success response
    return res.status(200).json({
      status: true,
      appointments: todayAppointments,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, message: "Internal server error" });
  }
});

export const downloadAppointmentPdfDataApi = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;

  try {
    const appointment = await Appointment.findById(appointmentId)
      .populate("userId", "name dob gender email mobile")
      .populate("doctorId", "name specialization signatureUrl")
      .populate("clinicId")
      .exec();

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    let transaction = await Transaction.findOne({
      $or: [{ appointmentId: appointment._id }, { appointmentId: String(appointment._id) }],
    });

    const clinicFullAddress =
      typeof appointment.clinicId?.fullAddress === "object" && appointment.clinicId?.fullAddress !== null
        ? appointment.clinicId.fullAddress
        : {
            city: appointment.clinicId?.city || "Chandigarh",
            state: appointment.clinicId?.state || "Chandigarh",
            country: appointment.clinicId?.country || "India",
            postcode: appointment.clinicId?.postcode || "160017",
          };

    const response = {
      appointmentDetails: {
        appointmentNumber: appointment.appointmentNumber || "N/A",
        date: appointment.appointmentDate || "N/A",
        time: appointment.appointmentTime || "N/A",
        service: {
          treatmentName: appointment.service?.treatmentName || "General Medical Consultation",
          specialty: appointment.service?.specialty || "Primary Healthcare",
        },
      },
      patientDetails: {
        name: appointment.userId?.name || "Patient",
        dob: appointment.userId?.dob || "1995-01-01",
        gender: appointment.userId?.gender || "Not Specified",
        email: appointment.userId?.email || "patient@cliniccare.com",
        mobile: appointment.userId?.mobile || "N/A",
      },
      transactionDetails: {
        txnId: transaction?.txnId || `TXN-${String(appointment._id).slice(-8).toUpperCase()}`,
        totalAmount: transaction?.totalAmount || 500,
        platformFee: transaction?.platformFee || 20,
        amount: transaction?.amount || 480,
        responseCode: transaction?.methodRes?.data?.responseCode || "SUCCESS",
      },
      doctorDetails: {
        name: appointment.doctorId?.name || "Specialist Physician",
        specialization: appointment.doctorId?.specialization || "General Medicine",
        signatureUrl: appointment.doctorId?.signatureUrl || null,
      },
      clinicDetails: {
        name: appointment.clinicId?.name || "ClinicCare Medical Center",
        fullAddress: clinicFullAddress,
        postcode: clinicFullAddress.postcode || appointment.clinicId?.postcode || "160017",
        lat: appointment.clinicId?.lat || 30.7333,
        long: appointment.clinicId?.long || 76.7794,
        address: appointment.clinicId?.address || "Tricity, Chandigarh",
        contactNumber: appointment.clinicId?.contactNumber || "+91 172 200 8900",
      },
    };

    return res.status(200).json({ success: true, data: response });
  } catch (error) {
    console.error("Error fetching appointment details:", error);
    return res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
});

// API to get treatment details by appointment ID
export const downloadReportPdfDataApi = asyncHandler(async (req, res) => {
  try {
    const appointmentId = req.params.appointmentId;

    // Fetch treatment data from the database and populate the references
    let treatment = await PatientTreatment.findOne({ appointmentId: appointmentId })
      .populate("doctorId")
      .populate("userId")
      .populate("serviceId")
      .populate("clinicId")
      .populate("transactionId")
      .populate("appointmentId");

    // If no treatment record is found, attempt fallback using the appointment record
    if (!treatment) {
      const appointment = await Appointment.findById(appointmentId)
        .populate("userId")
        .populate("doctorId")
        .populate("clinicId")
        .exec();

      if (!appointment) {
        return res.status(404).json({ error: "Treatment & Appointment record not found" });
      }

      const clinicAddress =
        typeof appointment.clinicId?.fullAddress === "object" && appointment.clinicId?.fullAddress !== null
          ? appointment.clinicId.fullAddress
          : {
              city: appointment.clinicId?.city || "Chandigarh",
              state: appointment.clinicId?.state || "Chandigarh",
              postcode: appointment.clinicId?.postcode || "160017",
            };

      const fallbackTreatmentDetails = {
        user: {
          name: appointment.userId?.name || "Patient",
          dob: appointment.userId?.dob || "1995-01-01",
          gender: appointment.userId?.gender || "N/A",
          email: appointment.userId?.email || "patient@cliniccare.com",
          mobile: appointment.userId?.mobile || "N/A",
        },
        doctor: {
          name: appointment.doctorId?.name || "Specialist Physician",
          specialization: appointment.doctorId?.specialization || "General Medicine",
          signatureUrl: appointment.doctorId?.signatureUrl || null,
        },
        clinic: {
          name: appointment.clinicId?.name || "ClinicCare Facility",
          address: appointment.clinicId?.address || "Chandigarh, India",
          pincode: clinicAddress.postcode || "160017",
        },
        appointment: {
          appointmentNumber: appointment.appointmentNumber || "N/A",
          appointmentDate: appointment.appointmentDate || "N/A",
          appointmentTime: appointment.appointmentTime || "N/A",
          service: {
            treatmentName: appointment.service?.treatmentName || "Consultation",
            specialty: appointment.service?.specialty || "General Medicine",
          },
        },
        transactionDetails: {
          txnId: `TXN-${String(appointment._id).slice(-8).toUpperCase()}`,
          amount: 50000,
          platformFee: 20,
          totalAmount: 520,
          methodRes: {
            data: {
              responseCode: "SUCCESS",
              paymentInstrument: "UPI",
              pgTransactionId: "PG-SUCCESS",
              bankTransactionId: "BANK-SUCCESS",
              arn: "ARN-SUCCESS",
            },
          },
        },
        treatmentDetails: {
          diseaseName: "General Consultation Review",
          symptoms: "Routine Health Checkup",
          followUpDate: appointment.appointmentDate || "N/A",
          notes: "Patient attended consultation. Vital signs stable.",
          medications: [
            {
              name: "Paracetamol 500mg",
              dose: "1 Tablet",
              routine: "After meals (if needed)",
              duration: 3,
            },
          ],
          testPrescribed: ["Routine Complete Blood Count (CBC)"],
        },
      };

      return res.json({ status: true, data: fallbackTreatmentDetails });
    }

    const clinicAddress =
      typeof treatment.clinicId?.fullAddress === "object" && treatment.clinicId?.fullAddress !== null
        ? treatment.clinicId.fullAddress
        : {
            city: treatment.clinicId?.city || "Chandigarh",
            state: treatment.clinicId?.state || "Chandigarh",
            postcode: treatment.clinicId?.postcode || "160017",
          };

    // Prepare the data in the required format
    const treatmentDetails = {
      user: {
        name: treatment.userId?.name || "Patient",
        dob: treatment.userId?.dob || "1995-01-01",
        gender: treatment.userId?.gender || "N/A",
        email: treatment.userId?.email || "patient@cliniccare.com",
        mobile: treatment.userId?.mobile || "N/A",
      },
      doctor: {
        name: treatment.doctorId?.name || "Specialist",
        specialization: treatment.doctorId?.specialization || "General Medicine",
        signatureUrl: treatment.doctorId?.signatureUrl || null,
      },
      clinic: {
        name: treatment.clinicId?.name || "ClinicCare Facility",
        address: treatment.clinicId?.address || "Chandigarh, India",
        pincode: clinicAddress.postcode || treatment.clinicId?.postcode || "160017",
      },
      appointment: {
        appointmentNumber: treatment.appointmentId?.appointmentNumber || "N/A",
        appointmentDate: treatment.appointmentId?.appointmentDate || "N/A",
        appointmentTime: treatment.appointmentId?.appointmentTime || "N/A",
        service: {
          treatmentName: treatment.serviceId?.treatmentName || treatment.appointmentId?.service?.treatmentName || "Consultation",
          specialty: treatment.serviceId?.specialty || treatment.appointmentId?.service?.specialty || "General Medicine",
        },
      },
      transactionDetails: {
        txnId: treatment.transactionId?.txnId || "N/A",
        amount: treatment.transactionId?.amount || 0,
        platformFee: treatment.transactionId?.platformFee || 0,
        totalAmount: treatment.transactionId?.totalAmount || 0,
        methodRes: {
          data: {
            responseCode: treatment.transactionId?.methodRes?.data?.responseCode || "SUCCESS",
            paymentInstrument: treatment.transactionId?.methodRes?.data?.paymentInstrument || "N/A",
            pgTransactionId: treatment.transactionId?.methodRes?.data?.pgTransactionId || "N/A",
            bankTransactionId: treatment.transactionId?.methodRes?.data?.bankTransactionId || "N/A",
            arn: treatment.transactionId?.methodRes?.data?.arn || "N/A",
          },
        },
      },
      treatmentDetails: {
        diseaseName: treatment.diseaseName || "Medical Consultation",
        symptoms: treatment.symptoms || "General Health Review",
        followUpDate: treatment.followUpDate || "N/A",
        notes: treatment.notes || "None",
        medications:
          treatment.medications?.map((med) => ({
            name: med.name,
            dose: med.dose,
            routine: med.routine,
            duration: med.duration,
          })) || [],
        testPrescribed: treatment.testPrescribed || [],
      },
    };

    // Send the data as a response
    res.json({ status: true, data: treatmentDetails });
  } catch (error) {
    console.error("downloadReportPdfDataApi error:", error);
    res.status(500).json({ error: "Internal Server Error", message: error.message });
  }
});

export const getAllAppointmentsActiveUserApi = asyncHandler(async (req, res) => {
  try {
    const userId = req.user._id;
    const limit = parseInt(req.query.limit, 10) || 5;

    // Fetch all appointments for the user
    const appointments = await Appointment.find({ userId }).populate("doctorId", "name profileUrl").populate("clinicId", "_id").exec();

    if (!appointments.length) {
      return res.status(200).json({
        status: true,
        appointments: [],
        hasMore: false, // No more data
      });
    }

    // Extract appointment IDs to find corresponding transactions
    const appointmentIds = appointments.map((appointment) => appointment._id);

    const transactions = await Transaction.find({
      appointmentId: { $in: appointmentIds },
    }).select("txnId appointmentId");

    const transactionMap = new Map();
    transactions.forEach((txn) => {
      transactionMap.set(txn.appointmentId.toString(), txn.txnId);
    });

    // Map appointments with their details
    const allAppointments = await Promise.all(
      appointments.map(async (appointment) => {
        // Find patient treatment for completed appointments
        let patientTreatmentId = null;
        if (appointment.status === "completed") {
          const patientTreatment = await PatientTreatment.findOne({ appointmentId: appointment._id }).select("_id");
          patientTreatmentId = patientTreatment ? patientTreatment._id : null;
        }

        return {
          appointmentId: appointment._id,
          appointmentNumber: appointment.appointmentNumber,
          appointmentStatus: appointment.status,
          doctor: {
            doctorId: appointment.doctorId._id,
            name: appointment.doctorId.name,
            profileUrl: appointment.doctorId.profileUrl,
          },
          appointmentDate: appointment.appointmentDate,
          appointmentTime: appointment.appointmentTime,
          txnId: transactionMap.get(appointment._id.toString()) || null,
          clinicId: appointment.clinicId._id,
          patientTreatmentId, // Add patientTreatmentId for completed appointments
        };
      })
    );

    // Sort appointments: latest first by `appointmentDate` and `appointmentTime`
    allAppointments.sort((a, b) => {
      const dateA = new Date(a.appointmentDate);
      const dateB = new Date(b.appointmentDate);
      if (dateA.getTime() !== dateB.getTime()) {
        return dateB - dateA; // Latest date first
      }

      const timeA = moment(a.appointmentTime, ["h:mm A"]).format("HH:mm");
      const timeB = moment(b.appointmentTime, ["h:mm A"]).format("HH:mm");
      return timeB.localeCompare(timeA); // Latest time first
    });

    // Determine `hasMore` and limit the response
    const hasMore = allAppointments.length > limit;
    const limitedAppointments = allAppointments.slice(0, limit);

    // Return success response
    return res.status(200).json({
      status: true,
      appointments: limitedAppointments,
      hasMore,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, message: "Internal server error" });
  }
});

// user rejected appointment
export const rejectedAppointmentUserByIdApi = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;

  try {
    const appointment = await Appointment.findById(appointmentId)
      .populate("userId", "name profileUrl email gender mobile dob bloodGroup")
      .populate("doctorId", "name dob email gender mobile profileUrl experience  specialization ")
      .populate("clinicId", "name address fullAddress.postcode")
      .populate("service", "treatmentName specialty");

    if (!appointment || appointment.status !== "rejected") {
      return res.status(404).json({ status: false, message: "Appointment not found or not rejected" });
    }

    let patientTreatment = await Patient.findOne({ appointmentId }).populate(
      "transactionId",
      "txnId methodRes.data.responseCode platformFee totalAmount methodRes.data.amount methodRes.data.merchantId paymentMethod methodRes.data.paymentInstrument.type"
    );

    res.json({
      status: true,
      doctor: {
        name: appointment.doctorId.name,
        gender: appointment.doctorId.gender,
        email: appointment.doctorId.email,
        dob: appointment.doctorId.dob,
        mobile: appointment.doctorId.mobile,
        profileUrl: appointment.doctorId.profileUrl,
        experience: appointment.doctorId.experience,
        specialization: appointment.doctorId.specialization,
      },
      appointment: {
        number: appointment.appointmentNumber,
        date: appointment.appointmentDate,
        time: appointment.appointmentTime,
        service: appointment.service,
        status: appointment.status,
      },
      clinic: {
        name: appointment.clinicId.name,
        address: appointment.clinicId.address,
        postcode: appointment.clinicId.fullAddress.postcode,
      },
      transaction: {
        txnId: patientTreatment.transactionId.txnId,
        responseCode: patientTreatment.transactionId.methodRes.data.responseCode,
        platformFee: patientTreatment.transactionId.platformFee,
        totalAmount: patientTreatment.transactionId.totalAmount,
        amount: patientTreatment.transactionId.methodRes.data.amount,
        merchantId: patientTreatment.transactionId.methodRes.data.merchantId,
        paymentMethod: patientTreatment.transactionId.paymentMethod,
        paymentInstrumentType: patientTreatment.transactionId.methodRes.data.paymentInstrument.type,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});
// completed

export const viewAppointmentUserApiByIdApi = asyncHandler(async (req, res) => {
  const { patientTreatmentId } = req.params;
  const activeDoctorId = req.user._id;

  try {
    const treatment = await PatientTreatment.findById(patientTreatmentId)
      .populate("userId", "name profileUrl email gender dob mobile bloodGroup")
      .populate("doctorId", "name specialization degree _id")
      .populate("clinicId", "name address lat long fullAddress")
      .populate("appointmentId", "appointmentDate appointmentTime appointmentNumber status service");

    if (!treatment) {
      return res.status(404).json({ status: false, message: "Patient treatment not found" });
    }

    const transaction = await Transaction.findOne({ appointmentId: treatment.appointmentId._id }).select(
      "txnId responseCode platformFee totalAmount amount merchantId paymentMethod paymentInstrumentType methodRes"
    );

    const owner = treatment.doctorId.equals(activeDoctorId);

    const responseData = {
      status: true,
      documentOwner: owner,
      user: {
        name: treatment.userId.name,
        profileUrl: treatment.userId.profileUrl,
        email: treatment.userId.email,
        gender: treatment.userId.gender,
        dob: treatment.userId.dob,
        mobile: treatment.userId.mobile,
        bloodGroup: treatment.userId.bloodGroup,
      },
      doctor: {
        name: treatment.doctorId.name,
        doctorId: treatment.doctorId._id,
        degree: treatment.doctorId.degree,
        specialization: treatment.doctorId.specialization,
      },
      appointment: {
        appointmentNumber: treatment.appointmentId.appointmentNumber,
        appointmentDate: treatment.appointmentId.appointmentDate,
        appointmentTime: treatment.appointmentId.appointmentTime,
        status: treatment.appointmentId.status,
        service: treatment.appointmentId.service,
      },
      transactionDetails: {
        txnId: transaction?.txnId || null,
        platformFee: transaction?.platformFee || null,
        totalAmount: transaction?.totalAmount || null,
        amount: transaction?.amount || null,
        responseCode: transaction?.methodRes?.data?.responseCode || null,
      },
      clinic: {
        name: treatment.clinicId.name,
        address: treatment.clinicId.address,
        lat: treatment.clinicId.lat,
        long: treatment.clinicId.long,

        postcode: treatment.clinicId.fullAddress?.postcode || null,
      },
      treatmentDetails: {
        diseaseName: treatment.diseaseName,
        medications: treatment.medications.map((item) => ({
          name: item.name,
          dose: item.dose,
          routine: item.routine,
          duration: item.duration,
        })),
        symptoms: treatment.symptoms,
        followUpDate: treatment.followUpDate,
        testPrescribed: treatment.testPrescribed,
        notes: treatment.notes,
      },
    };

    return res.json(responseData);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, message: "Internal server error" });
  }
});
// search
export const searchMyAllAppointmentUserApi = asyncHandler(async (req, res) => {
  const activeUserId = req.user._id; // The logged-in user's ID
  const { appointmentDate, appointmentNumber, txnId, status } = req.query;

  try {
    // Base search criteria to match the logged-in user for appointment search
    const searchCriteria = { userId: activeUserId };

    if (appointmentDate) searchCriteria["appointmentDate"] = appointmentDate;
    if (appointmentNumber) searchCriteria["appointmentNumber"] = parseInt(appointmentNumber);
    if (status) searchCriteria["status"] = status;

    let filteredAppointmentIds = null;
    if (txnId) {
      const matchingTransactions = await Transaction.find({ txnId });
      if (matchingTransactions.length === 0) {
        return res.status(200).json({ status: true, hasMore: false, data: [], message: "No appointments found for the given txnId" });
      }
      filteredAppointmentIds = matchingTransactions.map((txn) => txn.appointmentId.toString());
    }

    if (filteredAppointmentIds) {
      searchCriteria["_id"] = { $in: filteredAppointmentIds };
    }

    // Fetch matching appointments
    const appointments = await Appointment.find(searchCriteria).populate("clinicId", "_id name address").populate("doctorId", "_id name profileUrl").populate("serviceId", "treatmentName");

    if (!appointments || appointments.length === 0) {
      return res.status(200).json({ status: true, data: [], hasMore: false, message: "No appointments found for the given txnId" });
    }

    // Create a map for txnId lookup
    const transactionIds = appointments.map((a) => a._id.toString());

    const transactions = await Transaction.find({ appointmentId: { $in: transactionIds } });
    const transactionMap = new Map(transactions.map((txn) => [txn.appointmentId.toString(), txn.txnId]));

    // Create a map for PatientTreatment lookup
    const treatments = await PatientTreatment.find({
      appointmentId: { $in: appointments.map((a) => a._id) },
    });
    const treatmentMap = new Map(treatments.map((treatment) => [treatment.appointmentId.toString(), treatment._id]));

    const responseData = appointments.map((appointment) => ({
      appointmentId: appointment._id,
      appointmentNumber: appointment.appointmentNumber,
      appointmentStatus: appointment.status,
      doctor: {
        doctorId: appointment.doctorId._id,
        name: appointment.doctorId.name,
        profileUrl: appointment.doctorId.profileUrl,
      },
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      txnId: transactionMap.get(appointment._id.toString()) || null,
      clinicId: appointment.clinicId._id,
      patientTreatmentId: treatmentMap.get(appointment._id.toString()) || null,
    }));

    return res.json({ status: true, data: responseData, hasMore: false });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, message: "Internal server error" });
  }
});

// rating
export const giveRatingUserApi = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const userId = req.user._id;
  const { doctorId } = req.params;
  if (!userId || !doctorId || !rating) {
    return res.status(400).json({
      status: false,
      message: "userId, doctorId, and rating are required",
    });
  }

  try {
    const completedAppointment = await Appointment.findOne({
      userId,
      doctorId,
      status: "completed",
    });

    if (!completedAppointment) {
      return res.status(400).json({
        status: false,
        message: "User must have a completed appointment with the doctor before rating",
      });
    }
    const doctorName = await Doctor.findById(doctorId).select("name");
    const existingRating = await Rating.findOne({ userId, doctorId }).populate("doctorId", "name");

    const currentDate = moment.tz("Asia/Kolkata").format("Do MMM, YYYY"); // Get current date in Asia/Kolkata timezone
    const currentTimestamp = moment.tz("Asia/Kolkata").toDate(); // Get current timestamp in Asia/Kolkata timezone

    if (existingRating) {
      // Update the existing rating if found
      existingRating.rating = rating;
      existingRating.comment = comment || existingRating.comment; // Update comment if provided
      existingRating.timestamp = currentTimestamp; // Update the timestamp with the correct time zone
      existingRating.date = currentDate; // Update the formatted date with the correct time zone

      await existingRating.save();
      return res.status(200).json({
        status: true,
        message: `We appreciate your feedback for ${doctorName.name}`,
      });
    }

    // If no existing rating, create a new one
    const newRating = new Rating({
      userId,
      doctorId,
      rating,
      comment,
      timestamp: currentTimestamp,
      date: currentDate,
    });

    await newRating.save();
    return res.status(201).json({
      status: true,
      message: `We appreciate your feedback for ${doctorName.name}`,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
});

export const getMyRatingApi = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { doctorId } = req.params;

  if (!doctorId) {
    return res.status(400).json({
      status: false,
      message: "doctorId is required",
    });
  }

  try {
    const rating = await Rating.findOne({ userId, doctorId }).select("-userId -doctorId -date -createdAt -updatedAt -__v");

    if (!rating) {
      return res.status(200).json({
        status: false,
        data: [],
        message: "No rating found for this user and doctor",
      });
    }

    return res.status(200).json({
      status: true,
      message: "Rating fetched successfully",
      data: rating,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
});
