import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import Service from "../models/Services.model.js";
import Clinic from "../models/Clinic.model.js";
import User from "../models/User.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { v2 as cloudinary } from "cloudinary";
import { sendEmail } from "../utils/SendEmail.js";
import { userVerificationTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import jwt from "jsonwebtoken";
import PlatformFee from "../models/PlatformFee.model.js";
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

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
      // Directly upload to Cloudinary using the buffer
      const uploadResponse = await cloudinary.uploader.upload(req.file.path, {
        resource_type: "auto",
        folder: "clinicCare",
      });

      // Check if the upload was successful
      if (uploadResponse) {
        profileUrl = uploadResponse.secure_url; // Get the secure URL from the response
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
    const verificationLink = `${process.env.FRONTEND_URL}/api/v1/user/verify-user-email?token=${verificationToken}`;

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
    const service = await Service.findById(id).populate("doctorId", "name profileUrl experience specialization").populate("clinicId", "name address city state country lat long").exec();

    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    // Get the doctor details from the doctorId in the Service
    const doctorDetails = await Doctor.findById(service.doctorId).select("name profileUrl experience specialization").exec();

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
