import { handleOtpGenerationAdmin, handleVerifiedAdmin, sendOtpEmailToDoctor } from "../handlers/Admin.handler.js";
import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import User from "../models/User.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import mongoose from "mongoose";
import { completedDoctorAccountTemplate, rejectedDoctorAccountTemplate, bannedDoctorAccountTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";

// get active admin data
export const getMeActiveAdminDetailsApi = async (req, res) => {
  try {
    // Assuming req.user._id contains the logged-in admin's ID (from authentication middleware)
    const id = req.user._id;

    // Fetch admin details by ID
    const adminData = await Admin.findById(id).select(
      "-password -otp -expiredOtpAt -activeDevice -activeDeviceExpiresAt -createdAt -isSuperAdmin -isVerified -lastActiveAt -tokenVersion -updatedAt -__v -success"
    ); // Exclude sensitive fields like password, otp, etc.

    if (!adminData) {
      return res.status(404).json({ message: "Admin not found" });
    }

    // Send back the admin data
    res.status(200).json({
      success: true,
      data: adminData,
    });
  } catch (error) {
    // Handle any errors
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server error, unable to retrieve admin details",
    });
  }
};
// create admin account api
export const createAdminAccountApi = async (req, res) => {
  const { name, email, mobile, password, permission } = req.body;

  try {
    const existingEmail = await Promise.all([Admin.findOne({ email }), User.findOne({ email }), Doctor.findOne({ email })]);

    if (existingEmail.some((doc) => doc)) {
      return res.status(400).json({
        success: false,
        message: "This email is already associated with another account.",
      });
    }

    // Check if any admin exists with the same mobile number
    const existingAdmin = await Admin.findOne({ mobile });

    if (existingAdmin) {
      if (existingAdmin.isVerified) {
        return res.status(400).json({
          success: false,
          message: "Admin already exists with this mobile number.",
        });
      } else {
        return handleOtpGenerationAdmin(existingAdmin, res, true);
      }
    }

    // Create new admin if no existing email or mobile conflict is found
    const newAdmin = new Admin({
      name,
      email,
      mobile,
      password,
      permission,
    });

    // Handle OTP generation for the new admin
    return handleOtpGenerationAdmin(newAdmin, res);
  } catch (error) {
    // Catch and return server error
    return res.status(500).json({
      email,
      success: false,
      message: "Server error.",
      error: error.message,
    });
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

    // Compare OTPs as strings
    if (admin.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again.",
      });
    }

    if (admin.permission === "all") {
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
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};

// resend otp for account verification
export const resendOtpAdminCreateApi = async (req, res) => {
  const { email } = req.body;

  try {
    const admin = await Admin.findOne({ email });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found.",
      });
    }

    if (admin.isVerified) {
      return handleVerifiedAdmin(res);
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

    return handleOtpGenerationAdmin(admin, res, true);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};

// create doctor
export const createDoctorApi = async (req, res) => {
  try {
    const { name, email } = req.body;

    const admin = req.user;

    // Check for admin permissions
    if (!(admin.permission === "all" || admin.permission.includes("create"))) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to create a doctor.",
      });
    }
    const existingEmail = await Promise.all([Admin.findOne({ email }), User.findOne({ email }), Doctor.findOne({ email })]);

    if (existingEmail.some((doc) => doc)) {
      return res.status(400).json({
        success: false,
        message: "Doctor with this email already exists.",
      });
    }

    // Generate a random password
    const randomNumber = Math.floor(1000 + Math.random() * 9000);
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
    const randomPassword = `${formattedName}@${randomNumber}`;

    // Create a new doctor instance
    const newDoctor = new Doctor({
      name,
      email,
      password: randomPassword,
    });

    await newDoctor.save();

    newDoctor.generateOtp();
    await newDoctor.save();

    await sendOtpEmailToDoctor(newDoctor, randomPassword);

    return res.status(201).json({
      success: true,
      message: "Doctor account created successfully",
      data: newDoctor.email,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error creating doctor",
      error: error.message,
    });
  }
};

// get all submitted documents of doctor for verification [All]
export const getAllSubmittedDocumentsApi = asyncHandler(async (req, res) => {
  try {
    // Get page and limit from query params, default to page 1 and 10 records per page
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    // Calculate the number of documents to skip for pagination
    const skip = (page - 1) * limit;

    // Total count of submitted doctors for pagination (this should be done without pagination)
    const totalSubmittedDoctors = await Doctor.countDocuments({ applicationStatus: "submitted" });

    // Calculate total pages
    const totalPages = Math.ceil(totalSubmittedDoctors / limit);

    // Ensure the current page is within the valid range
    if (page > totalPages && totalPages > 0) {
      return res.status(400).json({
        success: false,
        message: `Page ${page} does not exist. The last page is ${totalPages}.`,
      });
    }

    // Find submitted doctors with pagination and sorting
    const submittedDoctors = await Doctor.find({ applicationStatus: "submitted" })
      .sort({ createdAt: -1, updatedAt: -1 })
      .select({
        password: 0,
        lastActiveAt: 0,
        status: 0,
        newAccountState: 0,
        adminMessage: 0,
        applicationStatus: 0,
        createdAt: 0,
        degreeUrl: 0,
        experience: 0,
        expiredOtpAt: 0,
        highlights: 0,
        hobbies: 0,
        isVerified: 0,
        licenseNumber: 0,
        licenseUrl: 0,
        otp: 0,
        signatureUrl: 0,
        tokenVersion: 0,
        updatedAt: 0,
        __v: 0,
      })
      .skip(skip) // Skip records based on current page
      .limit(limit) // Limit the number of records per page
      .exec();

    return res.status(200).json({
      success: true,
      message: "Submitted doctors retrieved successfully.",
      data: submittedDoctors,
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalSubmittedDoctors,
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching submitted doctors: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching submitted doctors.",
      error: error.message,
    });
  }
});

// only single data fetch
export const getDoctorByIdAdminApi = asyncHandler(async (req, res) => {
  try {
    // Extracting the ID from the request parameters
    let { id } = req.params;
    console.log("Received ID:", id);

    // Sanitize the ID by removing any unwanted characters (like %7D)
    id = id.replace(/%7D$/, ""); // This will remove the trailing %7D if it exists

    // Check if the ID is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID format.",
      });
    }

    // Fetch the doctor by ID
    const doctor = await Doctor.findById(id)
      .select(
        "-password -lastActiveAt -status -newAccountState -adminMessage -applicationStatus -lastActiveAt -status -isVerified -newAccountState -tokenVersion -createdAt -updatedAt -__v -expiredOtpAt -otp"
      )
      .exec();

    // Check if the doctor exists
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    // Return the doctor data
    return res.status(200).json({
      success: true,
      message: "Doctor retrieved successfully.",
      data: doctor,
    });
  } catch (error) {
    console.error("Error fetching doctor: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching doctor.",
      error: error.message,
    });
  }
});
export const changeDoctorStatusApi = asyncHandler(async (req, res) => {
  const { newStatus, adminMessage } = req.body;
  const doctorId = req.params.id;
  try {
    // Validate the new status
    const validStatuses = ["rejected", "completed", "banned"];
    if (!validStatuses.includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Valid statuses are 'rejected', 'completed', and 'banned'.",
      });
    }

    // Check if the admin has the required roles
    const adminRoles = req.user.permission; // Adjust this line according to how you manage user roles
    if (!adminRoles.includes("all") && !adminRoles.includes("update")) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to change doctor status.",
      });
    }

    // Find the doctor by ID
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    // Update doctor's status and adminMessage
    doctor.applicationStatus = newStatus;
    doctor.adminMessage = adminMessage || "success";
    if (newStatus === "completed") {
      doctor.isVerified = true;
    }
    await doctor.save();

    let emailTemplate;
    switch (newStatus) {
      case "completed":
        emailTemplate = completedDoctorAccountTemplate(doctor.name, doctor.email);
        break;
      case "rejected":
        emailTemplate = rejectedDoctorAccountTemplate(doctor.name, doctor.email, adminMessage);
        break;
      case "banned":
        emailTemplate = bannedDoctorAccountTemplate(doctor.name, adminMessage, doctor.email);
        break;
      default:
        break;
    }

    // Send the email
    await sendEmail(doctor.email, "Your Application Status Update", emailTemplate);

    return res.status(200).json({
      success: true,
      message: "Doctor status updated successfully.",
    });
  } catch (error) {
    console.error("Error changing doctor status: ", error);
    return res.status(500).json({
      success: false,
      message: "Error changing doctor status.",
      error: error.message,
    });
  }
});

// change password
export const adminChangePasswordApi = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const adminRoles = req.user.permission;
    const { password } = req.body;

    if (!id || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide both user ID and new password.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID format.",
      });
    }

    if (!adminRoles.includes("all") && !adminRoles.includes("update")) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to change user password.",
      });
    }

    const [doctor, admin, user] = await Promise.all([Doctor.findById(id), Admin.findById(id), User.findById(id)]);

    const foundUser = doctor || admin || user;

    if (!foundUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    foundUser.tokenVersion += 1;
    foundUser.password = password;
    await foundUser.save();

    return res.status(200).json({
      success: true,
      message: "Password updated successfully.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while updating the password.",
    });
  }
});

// search in doctor verification api

export const searchDoctorsSubmittedApi = asyncHandler(async (req, res) => {
  try {
    const { search } = req.params;

    let searchCriteria = {};

    if (search) {
      searchCriteria = {
        $or: [
          { email: { $regex: search, $options: "i" } }, // Partial match for email
          { mobile: { $regex: search, $options: "i" } }, // Partial match for mobile
          { name: { $regex: search, $options: "i" } }, // Partial match for name
          { gender: { $regex: search, $options: "i" } }, // Partial match for gender
          { specialization: { $regex: search, $options: "i" } }, // Partial match for specialization
          { licenseNumber: { $regex: search, $options: "i" } }, // Partial match for license number
        ],
      };
    }

    const doctors = await Doctor.find(searchCriteria) // Apply the searchCriteria here
      .select({
        password: 0,
        lastActiveAt: 0,
        status: 0,
        newAccountState: 0,
        adminMessage: 0,
        applicationStatus: 0,
        createdAt: 0,
        degreeUrl: 0,
        experience: 0,
        expiredOtpAt: 0,
        highlights: 0,
        hobbies: 0,
        isVerified: 0,
        licenseNumber: 0,
        licenseUrl: 0,
        otp: 0,
        signatureUrl: 0,
        tokenVersion: 0,
        updatedAt: 0,
        __v: 0,
      })
      .exec();

    if (doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No doctors found matching the search criteria.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Doctors retrieved successfully.",
      data: doctors,
    });
  } catch (error) {
    console.error("Error searching for doctors: ", error);
    return res.status(500).json({
      success: false,
      message: "Error searching for doctors.",
      error: error.message,
    });
  }
});
