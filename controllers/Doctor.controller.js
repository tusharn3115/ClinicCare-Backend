
import Doctor from "../models/Doctor.model.js";
import Clinic from "../models/Clinic.model.js";
import Services from "../models/Services.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary } from "../utils/Cloudinary.js";
import cloudinary from "cloudinary"; 
import fs from "fs";

const getPublicIdFromUrl = (url) => {
  const urlParts = url.split("/");
  return urlParts
    .slice(7)
    .join("/")
    .replace(/\.\w+$/, "");
};

export const uploadDoctorPersonalDetailsApi = asyncHandler(async (req, res) => {
  const { name, gender, mobile, dob, hobbies } = req.body;
  const doctorId = req.user._id;
  try {
    if (!name || !gender || !mobile || !dob || !Array.isArray(hobbies)) {
      return res.status(400).json({
        success: false,
        message: "All fields (name, gender, mobile, dob, hobbies) are required.",
      });
    }

    const existingDoctorWithMobile = await Doctor.findOne({ mobile, _id: { $ne: doctorId } });
    if (existingDoctorWithMobile) {
      return res.status(400).json({
        success: false,
        message: "Mobile number already in use by another doctor.",
      });
    }

    const updatedDoctor = await Doctor.findByIdAndUpdate(
      doctorId,
      {
        name,
        gender,
        mobile,
        dob,
        hobbies,
      },
      { new: true, runValidators: true }
    );

    if (!updatedDoctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Doctor's personal details updated successfully.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error updating doctor's personal details.",
      error: error.message,
    });
  }
});

export const uploadDoctorQualificationDetailsApi = asyncHandler(async (req, res) => {
  const { degree, licenseNumber, specialization, experience, highlights } = req.body;
  const doctorId = req.user._id;

  try {
    if (!degree || !licenseNumber || !specialization || !experience || !Array.isArray(highlights)) {
      return res.status(400).json({
        success: false,
        message: "All fields (degree, licenseNumber, specialization, experience, highlights) are required.",
      });
    }

    const updatedDoctor = await Doctor.findByIdAndUpdate(
      doctorId,
      {
        degree,
        licenseNumber,
        specialization,
        experience,
        highlights,
      },
      { new: true, runValidators: true }
    );

    if (!updatedDoctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Doctor's qualifications updated successfully.",
      data: updatedDoctor,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Error updating doctor's qualifications.",
      error: error.message,
    });
  }
});

// upload documents for verification
export const uploadFilesDocumentApi = asyncHandler(async (req, res) => {
  const doctorId = req.user._id;
  const uploadedFiles = req.files;

  try {
    // Check the current application status
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    // Check the application status
    const { applicationStatus } = doctor;

    if (applicationStatus === "banned") {
      return res.status(403).json({
        success: false,
        message: "You have reached your limit of verification for your doctor account. Contact admin for more details.",
      });
    }

    if (applicationStatus === "submitted") {
      return res.status(403).json({
        success: false,
        message: "Wait for admin verification. You can't change files until admin approves.",
      });
    }

    if (applicationStatus === "completed") {
      return res.status(403).json({
        success: false,
        message: "Contact admin to make file changes.",
      });
    }

    if (applicationStatus === "rejected") {
      // Delete old files from Cloudinary
      await Promise.all([
        cloudinary.v2.uploader.destroy(getPublicIdFromUrl(doctor.profileUrl), { resource_type: "image" }),
        cloudinary.v2.uploader.destroy(getPublicIdFromUrl(doctor.signatureUrl), { resource_type: "image" }),
        cloudinary.v2.uploader.destroy(getPublicIdFromUrl(doctor.licenseUrl), { resource_type: "image" }),
        cloudinary.v2.uploader.destroy(getPublicIdFromUrl(doctor.degreeUrl), { resource_type: "image" }),
      ]);
    }

    if (!uploadedFiles || Object.keys(uploadedFiles).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded.",
      });
    }

    const updatedData = {};

    // Loop through each uploaded file and upload to Cloudinary
    for (const field in uploadedFiles) {
      const file = uploadedFiles[field][0]; // Get the first file from the array
      const localFilePath = file.path; // Get the path of the uploaded file

      const uploadResponse = await uploadOnCloudinary(localFilePath); // Upload to Cloudinary

      // Check the response from Cloudinary
      if (uploadResponse.statusCode !== 200) {
        return res.status(uploadResponse.statusCode).json({
          success: false,
          message: uploadResponse.message,
        });
      }

      // Store the URL in the updatedData object based on the field name
      switch (field) {
        case "profileUrl":
          updatedData.profileUrl = uploadResponse.data.secure_url; // Store the Cloudinary URL
          break;
        case "signatureUrl":
          updatedData.signatureUrl = uploadResponse.data.secure_url;
          break;
        case "licenseUrl":
          updatedData.licenseUrl = uploadResponse.data.secure_url;
          break;
        case "degreeUrl":
          updatedData.degreeUrl = uploadResponse.data.secure_url;
          break;
        default:
          break;
      }
    }

    // Update application status to "submitted" after successful uploads
    const updatedDoctor = await Doctor.findByIdAndUpdate(
      doctorId,
      { ...updatedData, applicationStatus: "submitted" }, // Update application status to submitted
      { new: true, runValidators: true } // Return the updated document and run validators
    );

    if (!updatedDoctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    // Clean up the temp files from public/temp folder
    for (const field in uploadedFiles) {
      uploadedFiles[field].forEach((file) => {
        // Check if the file exists before deleting
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path); // Remove file from public/temp
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: "Files uploaded and URLs stored successfully. Application status updated. Please wait for a day for admin approval.",
    });
  } catch (error) {
    console.error("Error uploading files: ", error);
    return res.status(500).json({
      success: false,
      message: "Error uploading files.",
      error: error.message,
    });
  } finally {
    for (const field in uploadedFiles) {
      if (uploadedFiles[field]) {
        uploadedFiles[field].forEach((file) => {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path); // Ensure files are removed
          }
        });
      }
    }
  }
});

// get my details
export const getMyselfDoctor = asyncHandler(async (req, res) => {
  let id = req.user._id;
  try {
    const doctorData = await Doctor.findById(id).select("-password -lastActiveAt -status -newAccountState -tokenVersion -createdAt -updatedAt -expiredOtpAt -otp -__v");

    return res.status(200).json({ status: true, message: "data fetch successfully", data: doctorData });
  } catch (error) {
    console.error("Error uploading files: ", error);
    return res.status(500).json({
      success: false,
      message: "Error uploading files.",
      error: error.message,
    });
  }
});

// add clinic
export const addClinicGeneralDetailsApi = asyncHandler(async (req, res) => {
  try {
    const { name, address, contactNumber, lat, long, state, city, country } = req.body;
    const doctorId = req.user._id;
    const isVerified = req.user.isVerified;
    if (!isVerified) {
      return res.status(400).json({
        success: false,
        message: "You have to verify first to add a clinic.",
      });
    }

    // find duplicate
    const existingClinic = await Clinic.findOne({
      address,
      state,
      city,
      doctorId,//for all
      country,
    });

    if (existingClinic) {
      return res.status(400).json({
        success: false,
        message: "A clinic with the same address, state, city, and country already exists.",
      });
    }

    const clinic = new Clinic({
      name,
      address,
      contactNumber,
      state,
      city,
      country,
      lat,
      long,
      doctorId,
    });

    await clinic.save();

    return res.status(201).json({
      status: 200,
      message: "Clinic added successfully",
    });
  } catch (error) {
    console.error("Error adding clinic phase 1: ", error);
    return res.status(500).json({
      success: false,
      message: "Error in adding clinic data.",
      error: error.message,
    });
  }
});
