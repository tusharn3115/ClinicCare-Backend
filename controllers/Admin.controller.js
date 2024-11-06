import { handleOtpGenerationAdmin, handleVerifiedAdmin, sendAdminCreateEmail, sendOtpEmailToDoctor } from "../handlers/Admin.handler.js";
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
// update admin
// Utility function to validate password
const validatePassword = (password) => {
  if (password.length < 5) return "Password must be at least 5 characters long.";
  if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter.";
  if (!/[a-z]/.test(password)) return "Password must contain at least one lowercase letter.";
  if (!/[0-9]/.test(password)) return "Password must contain at least one number.";
  if (!/[\W_]/.test(password)) return "Password must contain at least one special character.";
  return null;
};

export const updateAdminAccountApi = async (req, res) => {
  const { id } = req.params;
  const { name, email, mobile, password, permission } = req.body;
  const adminRoles = req.user.permission;

  if (!adminRoles.includes("all") && !adminRoles.includes("update")) {
    return res.status(403).json({
      success: false,
      message: "You do not have permission to update admin details.",
    });
  }

  try {
    // Get current admin's details
    const currentAdmin = await Admin.findById(req.user._id);
    if (!currentAdmin) {
      return res.status(404).json({
        success: false,
        message: "Current admin not found.",
      });
    }

    // Find the admin to be updated
    const admin = await Admin.findById(id);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found.",
      });
    }

    // Prevent changing own permission
    if (currentAdmin._id.toString() === admin._id.toString() && permission && permission !== currentAdmin.permission) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own permission.",
      });
    }

    // Prevent an admin with 'update' permission from changing another admin's permission to 'all'
    if (currentAdmin.permission === "update" && permission === "all") {
      return res.status(400).json({
        success: false,
        message: "Admins with 'update' permission cannot assign 'all' permission.",
      });
    }

    // Prevent an admin with 'update' permission from downgrading an 'all' permission admin
    if (currentAdmin.permission === "update" && admin.permission === "all" && permission) {
      return res.status(400).json({
        success: false,
        message: "Admins with 'update' permission cannot downgrade an 'all' permission admin.",
      });
    }

    // Admin with 'all' permission can update any other admin, and can downgrade 'all' permission to another role based on creation date
    if (currentAdmin.permission === "all") {
      if (admin.permission === "all") {
        // Allow downgrading 'all' permission to any other role based on creation time
        if (admin.createdAt < currentAdmin.createdAt) {
          return res.status(403).json({
            success: false,
            message: "You cannot downgrade an 'all' permission admin who was created earlier than you.",
          });
        }
      } else {
        // Allow downgrading an admin's permission to 'all' based on creation time
        if (permission === "all" && admin.createdAt < currentAdmin.createdAt) {
          return res.status(403).json({
            success: false,
            message: "You cannot assign 'all' permission to an admin created earlier than you.",
          });
        }
      }
    } else {
      // If both admins have 'update' permission, check the creation date
      if (currentAdmin.permission === "update" && admin.permission === "update") {
        // Admins with 'update' permission can only update admins who were created later
        if (admin.createdAt < currentAdmin.createdAt) {
          return res.status(403).json({
            success: false,
            message: "You cannot update older accounts with 'update' permission.",
          });
        }
      }

      // Ensure only valid permissions are set (read, create, delete, update)
      if (permission && !["read", "create", "delete", "update"].includes(permission)) {
        return res.status(400).json({
          success: false,
          message: "Admins with 'update' permission can only assign 'read', 'create', 'delete', or 'update' permissions.",
        });
      }
    }

    // Check if the email or mobile already exists (excluding the current admin)
    const existingEmailAdmin = await Admin.findOne({ email: email, _id: { $ne: id } });
    if (existingEmailAdmin) {
      return res.status(400).json({
        success: false,
        message: "Email is already in use by another admin.",
      });
    }

    const existingMobileAdmin = await Admin.findOne({ mobile: mobile, _id: { $ne: id } });
    if (existingMobileAdmin) {
      return res.status(400).json({
        success: false,
        message: "Mobile number is already in use by another admin.",
      });
    }

    // Update fields if provided
    if (name) admin.name = name;
    if (email) admin.email = email;
    if (mobile) admin.mobile = mobile;
    if (permission && currentAdmin._id.toString() !== admin._id.toString()) admin.permission = permission;

    // Password handling: validate and update if password is provided
    if (password) {
      const passwordValidation = validatePassword(password);
      if (passwordValidation) {
        return res.status(400).json({
          success: false,
          message: passwordValidation,
        });
      }
      admin.password = password; // Ensure to hash the password before saving if necessary
      admin.tokenVersion += 1; // Increment tokenVersion to force logout if password is updated
    }

    // Save the updated admin details
    await admin.save();

    return res.status(200).json({
      success: true,
      message: "Admin details updated successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};

export const createAdminAccountPermissionApi = async (req, res) => {
  const { name, email, mobile, password, permission } = req.body;
  try {
    // Check if the user has permission to create an admin account
    if (!["all", "create"].includes(req.user.permission)) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to create an admin.",
      });
    }
    if (req.user.permission === "create" && permission === "all") {
      return res.status(403).json({
        success: false,
        message: "You can't assign 'all' permission.",
      });
    }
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
      }
    }

    const newAdmin = new Admin({
      name,
      email,
      mobile,
      password,
      permission,
    });
    let admin = await newAdmin.save();
    await sendAdminCreateEmail(admin);
    return res.status(201).json({
      message: "Admin account created successfully. Invite sent to admin for login.",
      success: true,
      email: admin.email,
    });
  } catch (error) {
    console.log(error);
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
    const formattedName = name
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join("_");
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

export const getAllAdminsApi = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Total count of admins for pagination
    const totalAdmins = await Admin.countDocuments();

    // Calculate total pages
    const totalPages = Math.ceil(totalAdmins / limit);

    // Ensure the requested page is within the valid range
    if (page > totalPages && totalPages > 0) {
      return res.status(400).json({
        success: false,
        message: `Page ${page} does not exist. The last page is ${totalPages}.`,
      });
    }

    // Fetch admins with pagination and sorting
    const admins = await Admin.find()
      .sort({ createdAt: -1, updatedAt: -1 })
      .select({
        password: 0,
        otp: 0,
        expiredOtpAt: 0,
        tokenVersion: 0,
        activeDeviceExpiresAt: 0,
        updatedAt: 0,
        createdAt: 0,
        isSuperAdmin: 0,
        isVerified: 0,

        __v: 0,
      })
      .skip(skip)
      .limit(limit)
      .exec();

    return res.status(200).json({
      success: true,
      message: "Admins retrieved successfully.",
      data: admins,
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalAdmins,
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching admins: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching admins.",
      error: error.message,
    });
  }
};

export const getAdminByIdApi = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Check if the user has the required permissions
  const userPermissions = req.user.permission;
  if (userPermissions !== "all" && userPermissions !== "read" && userPermissions !== "update") {
    return res.status(403).json({
      success: false,
      message: "You do not have permission to access this resource.",
    });
  }

  try {
    // Validate the provided ID
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Admin ID is required.",
      });
    }

    // Find the admin by ID
    const admin = await Admin.findById(id).select({
      password: 0,
      otp: 0,
      expiredOtpAt: 0,
      tokenVersion: 0,
      activeDeviceExpiresAt: 0,
      updatedAt: 0,
      createdAt: 0,
      isSuperAdmin: 0,
      isVerified: 0,
      __v: 0,
    });

    // If admin not found, return a 404 error
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found.",
      });
    }

    // Return the found admin
    return res.status(200).json({
      success: true,
      message: "Admin retrieved successfully.",
      data: admin,
    });
  } catch (error) {
    console.error("Error fetching admin: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching admin.",
      error: error.message,
    });
  }
});

export const adminSearchApi = asyncHandler(async (req, res) => {
  try {
    const { search } = req.params;
    const searchCriteria = {};

    // Check for "online" and allow partial match "on"
    if (search.toLowerCase().startsWith("on")) {
      searchCriteria.activeDevice = 1; // Active device is 1
    }
    // Check for "offline" and allow partial match "off"
    else if (search.toLowerCase().startsWith("off")) {
      searchCriteria.activeDevice = 0; // Active device is 0
    }
    // If searching for a date or time
    else {
      // Regex patterns
      const fullDateTimeRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/; // Matches "YYYY-MM-DD HH:mm:ss"
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/; // Matches "YYYY-MM-DD"
      const timeRegex = /^\d{2}:\d{2}:\d{2}$/; // Matches "HH:mm:ss"
      const yearRegex = /^\d{4}$/; // Matches "YYYY"
      const monthRegex = /^\d{4}-\d{2}$/; // Matches "YYYY-MM"

      let utcDateStart, utcDateEnd;

      // Try parsing the search input
      if (fullDateTimeRegex.test(search)) {
        // Parse the full date and time
        const dateParts = search.split(" ");
        const date = dateParts[0];
        const time = dateParts[1];

        // Convert IST to UTC (subtract 5 hours 30 minutes)
        const [year, month, day] = date.split("-").map(Number);
        const [hour, minute, second] = time.split(":").map(Number);
        utcDateStart = new Date(Date.UTC(year, month - 1, day, hour - 5, minute - 30, second));
        utcDateEnd = new Date(utcDateStart.getTime() + 1000); // Match for one second later
      } else if (dateRegex.test(search)) {
        // If searching by date only (YYYY-MM-DD)
        const [year, month, day] = search.split("-").map(Number);
        utcDateStart = new Date(Date.UTC(year, month - 1, day, 0, 0, 0)); // Start of the day in UTC
        utcDateEnd = new Date(Date.UTC(year, month - 1, day, 23, 59, 59)); // End of the day in UTC
      } else if (timeRegex.test(search)) {
        // If searching by time only (HH:mm:ss), match all dates at this time
        const [hour, minute, second] = search.split(":").map(Number);

        // Set the UTC search criteria to find all records matching the specified time
        const currentDate = new Date(); // Get the current date
        utcDateStart = new Date(Date.UTC(currentDate.getUTCFullYear(), currentDate.getUTCMonth(), currentDate.getUTCDate(), hour - 5, minute - 30, second));
        utcDateEnd = new Date(utcDateStart.getTime() + 1000); // Match for one second later
      } else if (yearRegex.test(search)) {
        // If searching by year (YYYY)
        const year = Number(search);
        utcDateStart = new Date(Date.UTC(year, 0, 1, 0, 0, 0)); // Start of the year in UTC
        utcDateEnd = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0)); // Start of the next year in UTC
      } else if (monthRegex.test(search)) {
        // If searching by month (YYYY-MM)
        const [year, month] = search.split("-").map(Number);
        utcDateStart = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0)); // Start of the month in UTC
        utcDateEnd = new Date(Date.UTC(year, month, 1, 0, 0, 0)); // Start of the next month in UTC
      }

      // If we have valid start and end dates for lastActiveAt search criteria
      if (utcDateStart && utcDateEnd) {
        searchCriteria.lastActiveAt = {
          $gte: utcDateStart,
          $lt: utcDateEnd,
        };
      } else {
        // Fallback to general search if no date match
        const regex = new RegExp(search, "i"); // Case-insensitive regex for search
        searchCriteria.$or = [{ name: { $regex: regex } }, { email: { $regex: regex } }, { mobile: { $regex: regex } }, { permission: { $regex: regex } }];
      }
    }

    // Fetch admins based on the search criteria
    const admins = await Admin.find(searchCriteria).exec();

    // If no admins matched the filter
    if (admins.length === 0) {
      return res.status(200).json({
        success: false,
        data: [],
        message: "No admins found matching your search criteria.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Admins retrieved successfully.",
      data: admins,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error searching for admins.",
      error: error.message,
    });
  }
});

export const deleteAdminApi = asyncHandler(async (req, res) => {
  const { adminId } = req.params; // Expecting the admin ID to delete in the request parameters
  const adminRoles = req.user.permission;
  try {
    // Get the current admin's details from the database
    const currentAdmin = await Admin.findById(req.user._id);

    if (!currentAdmin) {
      return res.status(404).json({
        success: false,
        message: "Current admin not found.",
      });
    }
    if (!adminRoles.includes("all") && !adminRoles.includes("delete")) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to delete this admin",
      });
    }
    // Find the admin to be deleted
    const adminToDelete = await Admin.findById(adminId);

    if (!adminToDelete) {
      return res.status(404).json({
        success: false,
        message: "Admin not found.",
      });
    }

    // Check if the current admin is trying to delete themselves
    if (currentAdmin._id.toString() === adminId) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete your own account.",
      });
    }

    // Check if the admin to be deleted is older than the current admin
    if (adminToDelete.createdAt < currentAdmin.createdAt) {
      return res.status(403).json({
        success: false,
        message: "You can only delete admins created after your own account.",
      });
    }

    // Delete the admin
    await Admin.findByIdAndDelete(adminId);

    return res.status(200).json({
      success: true,
      message: "Admin deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting admin: ", error);
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
});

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

export const getAllDoctorApi = asyncHandler(async (req, res) => {
  try {
    // Get page and limit from query params, default to page 1 and 10 records per page
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const skip = (page - 1) * limit;

    const totalDoctors = await Doctor.countDocuments();

    // Calculate total pages
    const totalPages = Math.ceil(totalDoctors / limit);

    // Ensure the current page is within the valid range
    if (page > totalPages && totalPages > 0) {
      return res.status(400).json({
        success: false,
        message: `Page ${page} does not exist. The last page is ${totalPages}.`,
      });
    }

    // Find all doctors with pagination and sorting
    const allDoctors = await Doctor.find()
      .sort({ createdAt: -1, updatedAt: -1 })
      .select({
        password: 0,
        lastActiveAt: 0,
        status: 0,
        newAccountState: 0,
        adminMessage: 0,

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

    console.log(allDoctors);

    return res.status(200).json({
      success: true,
      message: "All doctors retrieved successfully.",
      data: allDoctors,
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalDoctors,
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching doctors: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching doctors.",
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

    const searchCriteria = {
      applicationStatus: "submitted",
    };

    if (search) {
      searchCriteria.$or = [
        { email: { $regex: search, $options: "i" } },
        { mobile: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
        { gender: { $regex: search, $options: "i" } },
        { specialization: { $regex: search, $options: "i" } },
        { licenseNumber: { $regex: search, $options: "i" } },
      ];
    }

    const doctors = await Doctor.find(searchCriteria)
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

export const searchAllDoctorsApi = asyncHandler(async (req, res) => {
  try {
    const { search } = req.params;

    // Initialize search criteria
    const searchCriteria = {};

    if (search) {
      searchCriteria.$or = [
        { email: { $regex: search, $options: "i" } },
        { mobile: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
        { gender: { $regex: search, $options: "i" } },
        { specialization: { $regex: search, $options: "i" } },
        { licenseNumber: { $regex: search, $options: "i" } },
      ];

      // If search matches an application status, add it to the criteria
      searchCriteria.$or.push({ applicationStatus: search });
    }

    const doctors = await Doctor.find(searchCriteria)
      .select({
        password: 0,
        lastActiveAt: 0,
        status: 0,
        newAccountState: 0,
        adminMessage: 0,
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
