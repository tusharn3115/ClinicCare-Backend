import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import User from "../models/User.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const userRegisterApi = asyncHandler(async (req, res) => {
  const { name, dob, email, mobile, bloodGroup, address, state, city, country, password } = req.body;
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
      country,
      password,
      profileUrl,
    });
    await user.save();

    res.status(201).json({
      success: true,
      message: "User registered successfully!",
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
