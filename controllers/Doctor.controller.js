import Doctor from "../models/Doctor.model.js";
import Clinic from "../models/Clinic.model.js";
import Appointment from "../models/Appointment.model.js";
import Transaction from "../models/Transaction.model.js";
import PatientTreatment from "../models/PatientTreatment.model.js";
import User from "../models/User.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary } from "../utils/Cloudinary.js";
import { v2 as cloudinary } from "cloudinary";

import crypto from "crypto";
import axios from "axios";

import { sendEmail } from "../utils/SendEmail.js";
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});
import Service from "../models/Services.model.js";
import moment from "moment-timezone";
import Patient from "../models/Patient.model.js";
import { appointmentCompletedTemplate, appointmentRejectTemplate } from "../utils/EmailTemplate/TreatmentCompleteTheme.js";
import PlatformFee from "../models/PlatformFee.model.js";
import AppointmentTemp from "../models/AppointmentTemp.model.js";
import { createPaymentSendApi } from "../handlers/Common.handler.js";
import PatientTreatmentTemp from "../models/PatientTreatmentTemp.model.js";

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
    // Fetch the doctor's current application status
    const doctor = await Doctor.findById(doctorId);

    // Check if doctor exists and the application status
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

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
        message: "Your application is already submitted for verification. You cannot upload files until admin approves.",
      });
    }

    if (applicationStatus === "completed") {
      return res.status(403).json({
        success: false,
        message: "Your application is already completed. Please contact the admin to make any file changes.",
      });
    }

    // Ensure all required fields are present
    if (!name || !gender || !mobile || !dob || !Array.isArray(hobbies)) {
      return res.status(400).json({
        success: false,
        message: "All fields (name, gender, mobile, dob, hobbies) are required.",
      });
    }

    // Check if the mobile number is already in use by another doctor
    const existingDoctorWithMobile = await Doctor.findOne({ mobile, _id: { $ne: doctorId } });
    if (existingDoctorWithMobile) {
      return res.status(400).json({
        success: false,
        message: "Mobile number already in use by another doctor.",
      });
    }

    // Update the doctor's personal details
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

    // Check if update was successful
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
    // Fetch the doctor's current application status
    const doctor = await Doctor.findById(doctorId);

    // Check if doctor exists and the application status
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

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
        message: "Your application is already submitted for verification. You cannot upload files until admin approves.",
      });
    }

    if (applicationStatus === "completed") {
      return res.status(403).json({
        success: false,
        message: "Your application is already completed. Please contact the admin to make any file changes.",
      });
    }

    // Ensure all required fields are present
    if (!degree || !licenseNumber || !specialization || !experience || !Array.isArray(highlights)) {
      return res.status(400).json({
        success: false,
        message: "All fields (degree, licenseNumber, specialization, experience, highlights) are required.",
      });
    }

    // Update the doctor's qualification details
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

    // Check if update was successful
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
    // Check if doctor exists
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found.",
      });
    }

    // Check application status
    const { applicationStatus } = doctor;
    if (["banned", "submitted", "completed"].includes(applicationStatus)) {
      return res.status(403).json({
        success: false,
        message: `Cannot upload files. Your account is ${applicationStatus}. Contact admin for assistance.`,
      });
    }

    // Initialize updatedData object
    const updatedData = {};

    // Prepare to delete old images from Cloudinary
    const oldImageUrls = {
      profileUrl: doctor.profileUrl,
      signatureUrl: doctor.signatureUrl,
      licenseUrl: doctor.licenseUrl,
      degreeUrl: doctor.degreeUrl,
    };

    // Delete old images concurrently
    await Promise.all(
      Object.keys(uploadedFiles).map(async (field) => {
        if (oldImageUrls[field]) {
          const publicId = getPublicIdFromUrl(oldImageUrls[field]); // Get the public ID from the URL
          await cloudinary.uploader.destroy(publicId); // Delete image by public ID
        }
      })
    );

    // Handle file uploads concurrently (directly upload to Cloudinary)
    const uploadPromises = Object.keys(uploadedFiles).map(async (field) => {
      const fileUploads = uploadedFiles[field].map(async (file) => {
        try {
          const uploadResponse = await cloudinary.uploader.upload(file.path, {
            resource_type: "auto",
            folder: "clinicCare",
          });

          // Update corresponding field in updatedData
          if (field === "profileUrl") {
            updatedData.profileUrl = uploadResponse.secure_url;
          } else if (field === "signatureUrl") {
            updatedData.signatureUrl = uploadResponse.secure_url;
          } else if (field === "licenseUrl") {
            updatedData.licenseUrl = uploadResponse.secure_url;
          } else if (field === "degreeUrl") {
            updatedData.degreeUrl = uploadResponse.secure_url;
          }
        } catch (error) {
          console.error("Error during Cloudinary upload: ", error);
          throw new Error("Failed to upload files.");
        }
      });
      return Promise.all(fileUploads); // Handle all uploads for this field
    });

    await Promise.all(uploadPromises); // Wait for all file uploads to complete

    // Update doctor with new URLs and change status
    const updatedDoctor = await Doctor.findByIdAndUpdate(doctorId, { ...updatedData, applicationStatus: "submitted" }, { new: true, runValidators: true });

    return res.status(200).json({
      success: true,
      message: "Files uploaded successfully. Application status updated.",
    });
  } catch (error) {
    console.error("Error uploading files: ", error);
    return res.status(500).json({
      success: false,
      message: "Error uploading files.",
    });
  }
});

// get my details
export const getMyselfDoctor = asyncHandler(async (req, res) => {
  let id = req.user._id;
  try {
    const doctorData = await Doctor.findById(id).select("-password -lastActiveAt -status -newAccountState -tokenVersion -createdAt -updatedAt -expiredOtpAt -otp -__v -adminMessage  -isVerified");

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

// add clinic [phase 1]
export const addClinicGeneralDetailsApi = asyncHandler(async (req, res) => {
  try {
    const { name, address, contactNumber, lat, long, state, city, country, fullAddress, clinicId } = req.body;
    const doctorId = req.user._id;
    const isVerified = req.user.isVerified;

    if (!isVerified) {
      return res.status(400).json({
        success: false,
        message: "You have to verify first to add a clinic.",
      });
    }

    // If clinicId is provided, update the clinic
    if (clinicId) {
      const existingClinic = await Clinic.findOne({ _id: clinicId, doctorId });

      if (!existingClinic) {
        return res.status(404).json({
          success: false,
          message: "Clinic not found or does not belong to the doctor.",
        });
      }

      // Check for duplicates in the updated fields
      const duplicateClinic = await Clinic.findOne({
        _id: { $ne: clinicId }, // Exclude current clinicId from the search
        address,
        state,
        city,
        country,
      });

      if (duplicateClinic) {
        return res.status(400).json({
          success: false,
          message: "A clinic with the same address, state, city, and country already exists.",
        });
      }

      // Update clinic
      existingClinic.name = name;
      existingClinic.address = address;
      existingClinic.contactNumber = contactNumber;
      existingClinic.state = state;
      existingClinic.city = city;
      existingClinic.country = country;
      existingClinic.lat = lat;
      existingClinic.long = long;
      existingClinic.fullAddress = fullAddress;

      const updatedClinic = await existingClinic.save();

      return res.status(200).json({
        success: true,
        message: "Clinic updated successfully",
        clinicId: updatedClinic._id,
      });
    } else {
      // Check for duplicates when creating a new clinic
      const existingClinic = await Clinic.findOne({
        address,
        state,
        city,
        doctorId, //for all
        country,
      });

      if (existingClinic) {
        return res.status(400).json({
          success: false,
          message: "A clinic with the same address, state, city, and country already exists.",
        });
      }

      // Create new clinic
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
        fullAddress,
      });

      const data = await clinic.save();

      return res.status(201).json({
        success: true,
        message: "Clinic added successfully",
        clinicId: data._id,
      });
    }
  } catch (error) {
    console.error("Error adding/updating clinic: ", error);
    return res.status(500).json({
      success: false,
      message: "Error in adding or updating clinic data.",
      error: error.message,
    });
  }
});

// add working hour of clinic [Phase 2]
export const addClinicWorkingDaysDetailsApi = asyncHandler(async (req, res) => {
  try {
    const { day } = req.body;
    const doctorId = req.user._id;
    const isVerified = req.user.isVerified;
    const { clinicId } = req.params;

    // Check if the user is verified
    if (!isVerified) {
      return res.status(400).json({
        success: false,
        message: "You have to verify first to add a clinic.",
      });
    }

    // Find the clinic by ID
    const clinic = await Clinic.findById(clinicId);
    if (!clinic) {
      return res.status(404).json({ success: false, message: "Clinic not found." });
    }
    // Check if the doctor ID matches
    if (!clinic.doctorId.equals(doctorId)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to update this clinic's working days.",
      });
    }

    if (!day || !day.length) {
      return res.status(400).json({ message: "Day information is required." });
    }

    for (const d of day) {
      const { name, openingTime, closingTime, status } = d;

      if (!name || !status) {
        return res.status(400).json({ message: "Name and status are required for each day." });
      }

      // Check if the status is valid
      if (!["open", "closed"].includes(status)) {
        return res.status(400).json({ message: 'Status must be either "open" or "closed".' });
      }

      // If status is "open", check that opening and closing times are provided
      if (status === "open") {
        if (!openingTime || !closingTime) {
          return res.status(400).json({ message: 'Opening and closing times are required when the status is "open".' });
        }
      }
    }

    // Save the working days to the clinic
    clinic.day = day;
    let data = await clinic.save();

    return res.status(201).json({
      success: true,
      message: "Clinic working days successfully added",
      clinicId: data._id,
    });
  } catch (error) {
    console.error("Error adding clinic phase 2: ", error);
    return res.status(500).json({
      success: false,
      message: "Error in adding clinic data.",
      error: error.message,
    });
  }
});
// add clinic photos [Phase 3]
export const uploadClinicPhotosApi = asyncHandler(async (req, res) => {
  const uploadedFiles = {
    clinicPhotos: [],
    workPhotos: [],
  };

  try {
    if (!req.files || (req.files.clinicPhotos?.length === 0 && req.files.workPhotos?.length === 0)) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least one type of image (clinic or work).",
      });
    }

    const { clinicId } = req.params;
    const doctorId = req.user._id;
    const isVerified = req.user.isVerified;

    if (!isVerified) {
      return res.status(400).json({
        success: false,
        message: "You have to verify first to add a clinic.",
      });
    }

    const clinic = await Clinic.findById(clinicId);
    if (!clinic) {
      return res.status(404).json({
        success: false,
        message: "Clinic not found.",
      });
    }

    if (!clinic.doctorId.equals(doctorId)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to update this clinic's photos.",
      });
    }

    // Collect uploaded file arrays
    const clinicPhotosFiles = req.files["clinicPhotos"] || [];
    const workPhotosFiles = req.files["workPhotos"] || [];

    // Prepare promises for uploading to Cloudinary
    const uploadPromises = [];

    // Upload clinic photos to Cloudinary
    for (const file of clinicPhotosFiles) {
      const uploadPromise = uploadOnCloudinary(file.path) // Upload directly from file
        .then((uploadResponse) => {
          if (uploadResponse.statusCode === 200) {
            uploadedFiles.clinicPhotos.push(uploadResponse.data.secure_url); // Store URL
            return uploadResponse.data.secure_url;
          } else {
            throw new Error(uploadResponse.message);
          }
        });
      uploadPromises.push(uploadPromise);
    }

    // Upload work photos to Cloudinary
    for (const file of workPhotosFiles) {
      const uploadPromise = uploadOnCloudinary(file.path) // Upload directly from file
        .then((uploadResponse) => {
          if (uploadResponse.statusCode === 200) {
            uploadedFiles.workPhotos.push(uploadResponse.data.secure_url); // Store URL
            return uploadResponse.data.secure_url; // Return the URL
          } else {
            throw new Error(uploadResponse.message);
          }
        });
      uploadPromises.push(uploadPromise);
    }

    // Wait for all uploads to complete and get the URLs
    await Promise.all(uploadPromises);

    // Update clinic photos
    if (uploadedFiles.clinicPhotos.length > 0) {
      clinic.clinicPhotos.push(...uploadedFiles.clinicPhotos);
    }
    if (uploadedFiles.workPhotos.length > 0) {
      clinic.workPhotos.push(...uploadedFiles.workPhotos);
    }

    // Save the updated clinic document
    await clinic.save();

    return res.status(200).json({
      success: true,
      message: "Clinic photos and work photos uploaded successfully",
    });
  } catch (error) {
    console.error("Error uploading clinic photos: ", error);

    return res.status(500).json({
      success: false,
      message: "Error in uploading clinic photos.",
      error: error.message,
    });
  }
});

// delete clinic photos
export const deleteClinicPhotoApi = asyncHandler(async (req, res) => {
  const { clinicId } = req.params;
  const { photoUrl } = req.body;
  const doctorId = req.user._id;
  const isVerified = req.user.isVerified;

  // Check if photoUrl is provided
  if (!photoUrl) {
    return res.status(400).json({
      success: false,
      message: "Photo URL is required.",
    });
  }

  // Check if the user is verified
  if (!isVerified) {
    return res.status(400).json({
      success: false,
      message: "You have to verify first to add a clinic.",
    });
  }

  try {
    // Fetch the clinic by ID
    const clinic = await Clinic.findById(clinicId);
    if (!clinic) {
      return res.status(404).json({
        success: false,
        message: "Clinic not found.",
      });
    }

    // Check if the doctor ID matches
    if (!clinic.doctorId.equals(doctorId)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to update this clinic's photos.",
      });
    }

    // Check if the photo exists in either clinicPhotos or workPhotos
    const isClinicPhoto = clinic.clinicPhotos.includes(photoUrl);
    const isWorkPhoto = clinic.workPhotos.includes(photoUrl);

    if (!isClinicPhoto && !isWorkPhoto) {
      return res.status(404).json({
        success: false,
        message: "Photo not found in clinic photos or work photos.",
      });
    }

    // Get the public ID from the photo URL for Cloudinary deletion
    const publicId = getPublicIdFromUrl(photoUrl);

    // Delete the image from Cloudinary
    const deleteResponse = await cloudinary.v2.uploader.destroy(publicId, { resource_type: "image" });
    if (deleteResponse.result !== "ok") {
      return res.status(500).json({
        success: false,
        message: "Error deleting photo from Cloudinary.",
        error: deleteResponse,
      });
    }

    // Remove the photo URL from the appropriate array
    if (isClinicPhoto) {
      clinic.clinicPhotos = clinic.clinicPhotos.filter((url) => url !== photoUrl);
    }
    if (isWorkPhoto) {
      clinic.workPhotos = clinic.workPhotos.filter((url) => url !== photoUrl);
    }

    await clinic.save();

    return res.status(200).json({
      success: true,
      message: "Photo deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting clinic photo: ", error);
    return res.status(500).json({
      success: false,
      message: "Error in deleting clinic photo.",
      error: error.message,
    });
  }
});

export const getMyClinicsApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const skip = (page - 1) * limit;

    const totalClinics = await Clinic.countDocuments({ doctorId });

    const totalPages = Math.ceil(totalClinics / limit);

    // Ensure the current page is within the valid range
    if (page > totalPages && totalPages > 0) {
      return res.status(400).json({
        success: false,
        message: `Page ${page} does not exist. The last page is ${totalPages}.`,
      });
    }

    // Find clinics with pagination and sorting
    const clinics = await Clinic.find({ doctorId })
      .select("-createdAt -updatedAt -__v -lat -long -state -country -fullAddress -clinicPhotos -workPhotos -day -doctorId")
      .sort({ createdAt: -1, updatedAt: -1 })
      .skip(skip) // Skip records based on current page
      .limit(limit) // Limit the number of records per page
      .exec();

    return res.status(200).json({
      success: true,
      message: "Clinics retrieved successfully.",
      data: clinics,
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalClinics,
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching clinics: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching clinics.",
      error: error.message,
    });
  }
});

export const getMyClinicByIdApi = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const doctorId = req.user._id;

    const clinic = await Clinic.findById(id);

    if (!clinic) {
      return res.status(404).json({
        success: false,
        message: "Clinic not found.",
      });
    }

    // Check if the logged-in doctor owns this clinic
    if (clinic.doctorId.toString() !== doctorId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not the owner of this clinic data.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Clinic retrieved successfully.",
      data: clinic,
    });
  } catch (error) {
    console.error("Error fetching clinic: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching clinic.",
      error: error.message,
    });
  }
});

export const clinicMySearchApi = asyncHandler(async (req, res) => {
  try {
    const { search } = req.params;
    const doctorId = req.user._id;

    const searchCriteria = { doctorId };

    if (search) {
      searchCriteria.$or = [
        { name: { $regex: search, $options: "i" } },
        { address: { $regex: search, $options: "i" } },
        { contactNumber: { $regex: search, $options: "i" } },
        { city: { $regex: search, $options: "i" } },
      ];
    }

    const clinics = await Clinic.find(searchCriteria).select("-createdAt -updatedAt -__v -lat -long -state -country -fullAddress -clinicPhotos -workPhotos -day -doctorId").exec();

    return res.status(200).json({
      success: true,
      message: "Clinics retrieved successfully.",
      data: clinics,
    });
  } catch (error) {
    console.error("Error searching for clinics: ", error);
    return res.status(500).json({
      success: false,
      message: "Error searching for clinics.",
      error: error.message,
    });
  }
});

// delete clinic
export const deleteClinicApi = asyncHandler(async (req, res) => {
  const { clinicId } = req.params;
  const doctorId = req.user._id;
  const isVerified = req.user.isVerified;

  if (!isVerified) {
    return res.status(400).json({
      success: false,
      message: "You have to verify first to delete a clinic.",
    });
  }

  try {
    const clinic = await Clinic.findById(clinicId);
    if (!clinic) {
      return res.status(404).json({
        success: false,
        message: "Clinic not found.",
      });
    }

    // Check if the doctor ID matches
    if (!clinic.doctorId.equals(doctorId)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to delete this clinic.",
      });
    }

    // Check for associations in Appointment and Service models
    const [appointmentCount, serviceCount] = await Promise.all([Appointment.countDocuments({ clinicId }), Service.countDocuments({ clinicId })]);

    if (appointmentCount > 0 || serviceCount > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete clinic with associated appointments or services.",
      });
    }

    const deleteImages = async (photos) => {
      for (const photoUrl of photos) {
        const publicId = getPublicIdFromUrl(photoUrl);
        try {
          const deleteResponse = await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
        } catch (error) {
          console.error("Error during deletion:", error);
        }
      }
    };

    await deleteImages(clinic.clinicPhotos);

    await deleteImages(clinic.workPhotos);

    await Clinic.findByIdAndDelete(clinicId);

    return res.status(200).json({
      success: true,
      message: "Clinic deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting clinic: ", error);
    return res.status(500).json({
      success: false,
      message: "Error in deleting clinic.",
      error: error.message,
    });
  }
});

// service
export const getMyServicesApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const skip = (page - 1) * limit;

    const totalServices = await Service.countDocuments({ doctorId });

    const totalPages = Math.ceil(totalServices / limit);

    // Ensure the current page is within the valid range
    if (page > totalPages && totalPages > 0) {
      return res.status(400).json({
        success: false,
        message: `Page ${page} does not exist. The last page is ${totalPages}.`,
      });
    }

    // Find services with pagination, sorting, and populate clinic data
    const services = await Service.find({ doctorId })
      .populate("clinicId", "name address") // Populate clinic name and address
      .select("-createdAt -updatedAt -__v") // Exclude fields if necessary
      .sort({ createdAt: -1, updatedAt: -1 })
      .skip(skip) // Skip records based on current page
      .limit(limit) // Limit the number of records per page
      .exec();

    return res.status(200).json({
      success: true,
      message: "Services retrieved successfully.",
      data: services,
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalServices,
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching services: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching services.",
      error: error.message,
    });
  }
});
export const addDoctorServiceApi = async (req, res) => {
  try {
    const { treatmentName, specialty, fees, duration, limit, clinicId, description } = req.body;

    const existingService = await Service.findOne({
      treatmentName,
      specialty,
      doctorId: req.user._id,
      clinicId,
    });

    if (existingService) {
      return res.status(400).json({
        success: false,
        message: "A service with the same treatment name and specialty already exists for this doctor and clinic.",
      });
    }

    // Create a new service instance
    const newService = new Service({
      treatmentName,
      specialty,
      fees,
      duration,
      clinicId,
      description,
      limit,
      doctorId: req.user._id,
    });

    // Save the service to the database
    await newService.save();

    // Send a success response
    res.status(201).json({
      success: true,
      message: "Service added successfully.",
      data: newService,
    });
  } catch (error) {
    console.error("Error adding service:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error.",
      error: error.message,
    });
  }
};
export const serviceMySearchApi = asyncHandler(async (req, res) => {
  try {
    const { search } = req.params; // Expecting search term in params
    const doctorId = req.user._id; // Get the authenticated user's doctorId

    // Initialize the search criteria
    const searchCriteria = { doctorId };

    // Fetch services based on the doctorId
    const services = await Service.find(searchCriteria)
      .populate({
        path: "clinicId", // Reference to the Clinic model
        select: "name", // Select only the name field
      })
      .exec();

    // If there's a search term, filter the services based on the term
    if (search) {
      const regex = new RegExp(search, "i"); // Create a case-insensitive regex for search
      const filteredServices = services.filter((service) => {
        const clinicName = service.clinicId ? service.clinicId.name : "";
        return (
          clinicName.match(regex) || // Match by clinic name
          service.treatmentName.match(regex) || // Match by treatment name
          service.specialty.match(regex) || // Match by specialty
          service.fees.toString().match(regex) || // Match by fees as a string
          service.duration.toString().match(regex) // Match by duration as a string
        );
      });

      // Check if any services matched the filter
      if (filteredServices.length === 0) {
        return res.status(200).json({
          success: false,
          data: [],
          message: "No services found matching your search criteria.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Services retrieved successfully.",
        data: filteredServices,
      });
    }

    // If no search term is provided, return all services for the doctor
    return res.status(200).json({
      success: true,
      message: "Services retrieved successfully.",
      data: services,
    });
  } catch (error) {
    console.error("Error searching for services: ", error);
    return res.status(500).json({
      success: false,
      message: "Error searching for services.",
      error: error.message,
    });
  }
});
export const getServiceByIdApi = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const doctorId = req.user._id;

    const service = await Service.findById(id)
      .populate({
        path: "clinicId",
        select: "name",
      })
      .exec();

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    if (service.doctorId.toString() !== doctorId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not the owner of this data.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service retrieved successfully.",
      data: service,
    });
  } catch (error) {
    console.error("Error fetching service by ID: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching service by ID.",
      error: error.message,
    });
  }
});

export const updateDoctorServiceApi = async (req, res) => {
  try {
    const { id } = req.params;
    const { treatmentName, specialty, limit, fees, duration, clinicId, description } = req.body;
    const doctorId = req.user._id;

    const service = await Service.findById(id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    if (service.doctorId.toString() !== doctorId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not the owner of this data.",
      });
    }

    const existingService = await Service.findOne({
      _id: { $ne: id },
      treatmentName,
      specialty,
      doctorId,
      clinicId,
    });

    if (existingService) {
      return res.status(400).json({
        success: false,
        message: "A service with the same treatment name and specialty already exists for this doctor and clinic.",
      });
    }

    const updatedService = await Service.findByIdAndUpdate(
      id,
      {
        treatmentName,
        specialty,
        fees,
        duration,
        clinicId,
        limit,
        description,
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "Service updated successfully.",
      data: updatedService,
    });
  } catch (error) {
    console.error("Error updating service:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error.",
      error: error.message,
    });
  }
};

export const deleteMyDoctorServiceApi = async (req, res) => {
  try {
    const { id } = req.params; // Get the service ID from the URL
    const doctorId = req.user._id; // Get the authenticated user's doctorId

    // Find the service by ID
    const service = await Service.findById(id);

    // If the service is not found, return an error
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found.",
      });
    }

    // Check if the current user is the owner of the service
    if (service.doctorId.toString() !== doctorId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not the owner of this data.",
      });
    }

    // Delete the service
    await Service.findByIdAndDelete(id);

    // Send a success response
    return res.status(200).json({
      success: true,
      message: "Service deleted successfully.",
    });
  } catch (error) {
    console.error("Error deleting service:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error.",
      error: error.message,
    });
  }
};

// Helper function to convert time string (HH:MM AM/PM) to minutes
const convertToMinutes = (time) => {
  const [timeStr, period] = time.split(" ");
  const [hours, minutes] = timeStr.split(":").map(Number);
  let totalMinutes = hours * 60 + minutes;

  // If the time is PM and it's not 12 PM, add 12 hours (720 minutes)
  if (period === "pm" && hours !== 12) {
    totalMinutes += 720;
  }
  // If it's AM and it's 12 AM, we need to set the hour to 0
  if (period === "am" && hours === 12) {
    totalMinutes -= 720;
  }

  return totalMinutes;
};

// Get detailed appointments, including delayed ones
export const getDetailedAppointmentsApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;
    const today = moment.tz("Asia/Kolkata").format("YYYY-MM-DD");
    const type = req.query.type?.trim();

    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Base filter for today's appointments by the doctor
    let filter = {
      doctorId,
      appointmentDate: today, // Only consider today's appointments
    };

    // If the type is 'delayed', filter for pending appointments where the time has passed
    if (type === "delayed") {
      filter.status = "pending"; // Ensure we only look at pending appointments for delayed
    } else if (type && type !== "all" && type !== "pending") {
      // Handle other specific types like 'completed', 'rejected', or any other status
      filter.status = type; // Directly use the type (e.g., 'completed', 'rejected', etc.)
    }

    const currentTimeInIST = moment.tz("Asia/Kolkata").format("h:mm:ss a");
    const currentTimeInMinutes = convertToMinutes(currentTimeInIST);

    // Query appointments based on the filter with pagination
    const appointments = await Appointment.find(filter)
      .select("appointmentNumber appointmentDate appointmentTime service clinicId userId status")
      .populate({
        path: "userId",
        model: User,
        select: "name dob profileUrl _id",
      })
      .populate({
        path: "clinicId",
        model: Clinic,
        select: "address",
      })
      .skip(skip)
      .limit(limit)
      .exec();

    // Sort appointments by appointmentTime in ascending order
    appointments.sort((a, b) => {
      const timeA = convertToMinutes(a.appointmentTime);
      const timeB = convertToMinutes(b.appointmentTime);
      return timeA - timeB;
    });

    const delayedAppointments = appointments.filter((appointment) => {
      const appointmentTimeInMinutes = convertToMinutes(appointment.appointmentTime);
      return appointmentTimeInMinutes <= currentTimeInMinutes && appointment.status === "pending";
    });

    if (type === "delayed") {
      // Return delayed appointments in the required format including status
      const data = delayedAppointments.map((appointment) => ({
        appointmentId: appointment._id.toString(), // Convert ObjectId to string
        appointmentNumber: appointment.appointmentNumber,
        userName: appointment.userId?.name,
        userDob: appointment.userId?.dob,
        userId: appointment.userId?._id,
        userProfileUrl: appointment.userId?.profileUrl,
        treatmentName: appointment.service?.treatmentName,
        specialty: appointment.service?.specialty,
        clinicAddress: appointment.clinicId?.address,
        appointmentDate: appointment.appointmentDate,
        appointmentTime: appointment.appointmentTime,
        status: appointment.status,
      }));

      return res.status(200).json({
        success: true,
        message: "Delayed appointments retrieved successfully.",
        data: data.length ? data : [],
      });
    }

    // For "pending", we want to include only non-delayed pending appointments
    let data = [];

    if (type === "pending") {
      // Filter pending appointments to exclude delayed ones
      data = appointments.filter((appointment) => {
        const appointmentTimeInMinutes = convertToMinutes(appointment.appointmentTime);
        return appointment.status === "pending" && appointmentTimeInMinutes >= currentTimeInMinutes;
      });
    } else {
      // For all other types (completed, rejected, etc.), return all the appointments matching the type
      data = appointments.filter((appointment) => appointment.status === type || type === "all");
    }

    // Sort the filtered appointments by appointmentTime in ascending order
    data.sort((a, b) => {
      const timeA = convertToMinutes(a.appointmentTime);
      const timeB = convertToMinutes(b.appointmentTime);
      return timeA - timeB;
    });

    // Format the data for response
    const formattedData = data.map((appointment) => ({
      appointmentId: appointment._id.toString(),
      appointmentNumber: appointment.appointmentNumber,
      userName: appointment.userId?.name,
      userDob: appointment.userId?.dob,
      userId: appointment.userId?._id,
      userProfileUrl: appointment.userId?.profileUrl,
      treatmentName: appointment.service?.treatmentName,
      specialty: appointment.service?.specialty,
      clinicAddress: appointment.clinicId?.address,
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      status: appointment.status,
    }));

    // Pagination logic
    const totalAppointments = await Appointment.countDocuments({ doctorId, appointmentDate: today });
    const totalPages = Math.ceil(totalAppointments / limit); // Assuming limit of 10 items per page

    return res.status(200).json({
      success: true,
      message: "Appointments retrieved successfully.",
      data: formattedData.length ? formattedData : [],
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalAppointments,
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching detailed appointments: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching detailed appointments.",
      error: error.message,
    });
  }
});

export const getAppointmentStatsApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;
    const today = new Date().toISOString().split("T")[0]; // Get today's date in YYYY-MM-DD format

    // Get the current time in IST (Asia/Kolkata timezone)
    const currentTimeInIST = new Date().toLocaleTimeString("en-IN", { hour12: true, timeZone: "Asia/Kolkata" });
    const currentTimeInMinutes = convertToMinutes(currentTimeInIST);

    // Base filter for today's appointments by the doctor
    const filter = {
      doctorId,
      appointmentDate: today, // Only consider today's appointments
    };

    // Query for all appointments for today
    const appointments = await Appointment.find(filter)
      .select("appointmentNumber appointmentDate appointmentTime service clinicId userId status")
      .populate({
        path: "userId",
        model: User,
        select: "name dob profileUrl",
      })
      .populate({
        path: "clinicId",
        model: Clinic,
        select: "address",
      })
      .exec();

    // Calculate the different types of orders
    const totalOrders = appointments.length;

    // Filter for pending appointments that are not delayed
    const pendingOrdersNotDelayed = appointments.filter((appointment) => {
      const appointmentTimeInMinutes = convertToMinutes(appointment.appointmentTime);
      return appointment.status === "pending" && appointmentTimeInMinutes >= currentTimeInMinutes;
    });

    // Filter for delayed appointments (pending but with a time that has passed)
    const delayedOrders = appointments.filter((appointment) => {
      const appointmentTimeInMinutes = convertToMinutes(appointment.appointmentTime);
      return appointment.status === "pending" && appointmentTimeInMinutes < currentTimeInMinutes;
    });

    // Filter for completed orders
    const completedOrders = appointments.filter((appointment) => appointment.status === "completed");

    // Filter for rejected orders
    const rejectedOrders = appointments.filter((appointment) => appointment.status === "rejected");

    // Calculate the counts for each status
    const totalPendingOrdersNotDelayed = pendingOrdersNotDelayed.length;
    const totalDelayedOrders = delayedOrders.length;
    const totalCompletedOrders = completedOrders.length;
    const totalRejectedOrders = rejectedOrders.length;

    // Calculate total earnings from completed appointments only (using service.fees)
    const totalEarningsToday = completedOrders.reduce((total, appointment) => {
      // Ensure that service and fees exist
      if (appointment.service && appointment.service.fees) {
        return total + appointment.service.fees; // Accumulate service fees for completed appointments
      }
      return total;
    }, 0);

    return res.status(200).json({
      success: true,
      message: "Appointment stats retrieved successfully.",
      data: {
        totalOrders,
        totalPendingOrdersNotDelayed,
        totalDelayedOrders,
        totalCompletedOrders,
        totalRejectedOrders,
        totalEarningsToday, // Earnings from completed appointments only
      },
    });
  } catch (error) {
    console.error("Error fetching appointment stats: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching appointment stats.",
      error: error.message,
    });
  }
});

export const getTodayAppointmentByAppointmentNumber = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { appointmentNumber } = req.params;

    if (!appointmentNumber || appointmentNumber.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Missing appointment number.",
      });
    }

    const normalizedAppointmentNumber = appointmentNumber.toString().trim();

    const todayDate = moment.tz("Asia/Kolkata").format("YYYY-MM-DD");

    const filter = {
      doctorId,
      appointmentNumber: normalizedAppointmentNumber,
      appointmentDate: todayDate,
    };

    const appointments = await Appointment.find(filter)
      .select("appointmentNumber appointmentDate appointmentTime service clinicId userId status")
      .populate({
        path: "userId",
        model: User,
        select: "name dob profileUrl gender _id",
      })
      .populate({
        path: "clinicId",
        model: Clinic,
        select: "address",
      })
      .exec();

    if (!appointments || appointments.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No appointments found for today's date with the given appointment number.",
        data: [],
      });
    }

    const formattedData = appointments.map((appointment) => {
      const user = appointment.userId ? appointment.userId : {};
      const clinic = appointment.clinicId ? appointment.clinicId : {};

      return {
        appointmentId: appointment._id ? appointment._id.toString() : "N/A", // Ensure appointmentId is valid
        appointmentNumber: appointment.appointmentNumber ? appointment.appointmentNumber : "N/A",
        userName: user.name || "N/A",
        userDob: user.dob || "N/A",
        userProfileUrl: user.profileUrl || "N/A",
        userGender: user.gender || "N/A",
        userId: user?._id,
        treatmentName: appointment.service?.treatmentName || "N/A",
        specialty: appointment.service?.specialty || "N/A",
        clinicAddress: clinic.address || "N/A",
        appointmentDate: appointment.appointmentDate || "N/A",
        appointmentTime: appointment.appointmentTime || "N/A",
        status: appointment.status || "N/A",
      };
    });

    return res.status(200).json({
      success: true,
      message: "Appointments retrieved successfully.",
      data: formattedData,
    });
  } catch (error) {
    console.error("Error fetching today's appointment by appointment number: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching today's appointment by appointment number.",
      error: error.message,
    });
  }
});

export const getTodayAppointmentsByUserName = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { userName } = req.params;

    // Ensure userName is provided and is a string
    if (!userName || typeof userName !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing user name.",
      });
    }

    // Trim userName to avoid leading/trailing spaces and convert to lowercase for comparison
    const trimmedUserName = userName.trim().toLowerCase();

    // Get today's date in the 'YYYY-MM-DD' format, adjusted to Asia/Kolkata timezone
    const todayDate = moment.tz("Asia/Kolkata").format("YYYY-MM-DD"); // Get today's date in the correct format

    // Fetch appointments by doctorId and today's date, with added status check
    const appointments = await Appointment.find({
      doctorId, // Ensure only appointments for the logged-in doctor are retrieved
      appointmentDate: todayDate, // Filter for today's appointments
    })

      .select("appointmentNumber appointmentDate appointmentTime service clinicId userId status")
      .populate({
        path: "clinicId",
        model: Clinic,
        select: "address",
      })
      .exec();

    const filteredAppointments = [];
    for (const appointment of appointments) {
      const user = await User.findById(appointment.userId).select("name dob profileUrl gender _id");

      if (user && user.name.toLowerCase().includes(trimmedUserName)) {
        filteredAppointments.push({
          appointmentId: appointment._id.toString(),
          appointmentNumber: appointment.appointmentNumber,
          userName: user.name,
          userDob: user.dob,
          userId: user._id,
          userProfileUrl: user.profileUrl,
          userGender: user.gender,
          treatmentName: appointment.service?.treatmentName,
          specialty: appointment.service?.specialty,
          clinicAddress: appointment.clinicId?.address,
          appointmentDate: appointment.appointmentDate,
          appointmentTime: appointment.appointmentTime,
          status: appointment.status,
        });
      }
    }

    // Return results
    if (filteredAppointments.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No appointments found for the given user name on today's date.",
        data: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Appointments retrieved successfully.",
      data: filteredAppointments,
    });
  } catch (error) {
    console.error("Error fetching today's appointments by user name: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching today's appointments by user name.",
      error: error.message,
    });
  }
});

export const getTodayAppointmentsByTreatmentName = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { treatmentName } = req.params;

    if (!treatmentName || typeof treatmentName !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing treatment name.",
      });
    }

    const todayDate = new Date().toISOString().split("T")[0];

    const filter = {
      doctorId,
      appointmentDate: todayDate,
      "service.treatmentName": { $regex: treatmentName, $options: "i" },
    };

    const appointments = await Appointment.find(filter)
      .select("appointmentNumber appointmentDate appointmentTime service clinicId userId status")
      .populate({
        path: "userId",
        model: User,
        select: "name dob profileUrl gender _id",
      })
      .populate({
        path: "clinicId",
        model: Clinic,
        select: "address",
      })
      .exec();

    if (appointments.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No appointments found for the given treatment name on today's date.",
        data: [],
      });
    }

    const formattedData = appointments.map((appointment) => ({
      appointmentId: appointment._id.toString(),
      appointmentNumber: appointment.appointmentNumber,
      userName: appointment.userId?.name,
      userDob: appointment.userId?.dob,
      userId: appointment.userId?._id,
      userProfileUrl: appointment.userId?.profileUrl,
      userGender: appointment.userId?.gender,
      treatmentName: appointment.service?.treatmentName,
      specialty: appointment.service?.specialty,
      clinicAddress: appointment.clinicId?.address,
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      status: appointment.status,
    }));

    return res.status(200).json({
      success: true,
      message: "Appointments retrieved successfully.",
      data: formattedData,
    });
  } catch (error) {
    console.error("Error fetching today's appointments by treatment name: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching today's appointments by treatment name.",
      error: error.message,
    });
  }
});

export const searchTodayAppointmentsByTime = asyncHandler(async (req, res) => {
  try {
    let { time } = req.params;
    time = decodeURIComponent(time);

    const normalizedTime = normalizeTimeFormat(time);

    const todayDate = moment.tz("Asia/Kolkata").format("YYYY-MM-DD");

    const filter = {
      doctorId: req.user._id,
      appointmentDate: todayDate,
      appointmentTime: normalizedTime,
    };

    const appointments = await Appointment.find(filter)
      .select("appointmentNumber appointmentDate appointmentTime service clinicId userId status")
      .populate({
        path: "userId",
        model: "User",
        select: "name dob profileUrl gender _id",
      })
      .populate({
        path: "clinicId",
        model: "Clinic",
        select: "address",
      })
      .exec();

    const formattedData = appointments.map((appointment) => ({
      appointmentId: appointment._id.toString(),
      appointmentNumber: appointment.appointmentNumber,
      userName: appointment.userId?.name,
      userDob: appointment.userId?.dob,
      userId: appointment.userId?._id,
      userProfileUrl: appointment.userId?.profileUrl,
      userGender: appointment.userId?.gender,
      treatmentName: appointment.service?.treatmentName,
      specialty: appointment.service?.specialty,
      clinicAddress: appointment.clinicId?.address,
      appointmentDate: appointment.appointmentDate,
      appointmentTime: appointment.appointmentTime,
      status: appointment.status,
    }));

    return res.status(200).json({
      success: true,
      message: "Appointments retrieved successfully.",
      data: formattedData,
    });
  } catch (error) {
    console.error("Error fetching appointments by time:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching appointments by time.",
      error: error.message,
    });
  }
});

// Helper function to normalize time format (ensuring leading zero for single digits)
function normalizeTimeFormat(time) {
  const match = time.match(/^(\d{1,2}):(\d{2})\s(AM|PM)$/i);
  if (match) {
    const hour = match[1].padStart(2, "0"); // Add leading zero for hours like 4 -> 04
    const minute = match[2];
    const period = match[3].toLowerCase(); // Make 'AM' or 'PM' lowercase
    return `${hour}:${minute} ${period}`; // Format as '04:00 pm'
  }
  return time; // If format doesn't match, return the original value (you can add more validation if needed)
}

// fetch appointment by id
export const fetchDoctorAppointmentById = async (req, res) => {
  const { appointmentId } = req.params;

  try {
    // Fetch appointment from Appointment collection
    const appointment = await Appointment.findById(appointmentId).populate("userId").populate("doctorId").populate("serviceId").exec();

    if (!appointment) {
      return res.status(404).json({ status: false, error: "Appointment not found" });
    }

    const user = appointment.userId;
    const doctor = appointment.doctorId;
    const service = appointment.serviceId;
    const transaction = await Transaction.findOne({ appointmentId });

    const response = {
      appointmentNumber: appointment.appointmentNumber,
      patientName: user.name,
      patientEmail: user.email,
      patientMobile: user.mobile,
      patientProfileUrl: user.profileUrl,
      patientUserId: user._id,
      patientGender: user.gender,
      patientDob: user.dob,
      patientBloodGroup: user.bloodGroup,
      doctorName: doctor.name,
      doctorSpecialization: doctor.specialization,
      treatmentName: service.treatmentName,
      treatmentSpecialty: service.specialty,
      appointmentTime: appointment.appointmentTime,
      appointmentDate: appointment.appointmentDate,
      appointmentFees: service.fees,
      transactionId: transaction ? transaction.txnId : null,
      transactionAmount: transaction ? transaction.amount : null,
      transactionPaymentFeeAmount: transaction ? transaction.platformFee : null,
      transactionStatus: transaction ? transaction.methodRes.data.responseCode : null,
    };

    return res.status(200).json({ status: true, response });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, error: "Internal Server Error" });
  }
};

//  Today Appointment
// process appointment
export const processAppointmentByAppointmentId = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { followUpDate, notes, testPrescribed, diseaseName, symptoms, treatmentOutcome, medications } = req.body;
    const activeDoctorId = req.user._id;
    if (!appointmentId || !diseaseName || !symptoms || !medications || medications.length === 0) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const existingTreatment = await PatientTreatment.findOne({ appointmentId });
    if (existingTreatment) {
      return res.status(400).json({ message: "Treatment already added for this appointment." });
    }

    const patientData = await Patient.findOne({ appointmentId: appointmentId });
    if (!patientData) {
      return res.status(404).json({ status: false, message: "No patient found with this appointment id" });
    }

    const appointmentData = await Appointment.findById(appointmentId);
    if (!appointmentData) {
      return res.status(404).json({ status: false, message: "No Patient found with this appointment id" });
    }

    const doctorId = appointmentData.doctorId;
    if (!doctorId.equals(activeDoctorId)) {
      return res.status(403).json({ message: "You do not have permission to add treatment for this appointment." });
    }
    const patientId = patientData._id;
    const serviceId = appointmentData.serviceId;
    const clinicId = appointmentData.clinicId;
    const transactionId = patientData.transactionId;
    const userId = patientData.userId;

    const newTreatment = new PatientTreatment({
      patientId,
      userId,
      appointmentId,
      transactionId,
      doctorId,
      serviceId,
      testPrescribed,
      clinicId,
      medications,
      followUpDate,
      notes,
      diseaseName,
      symptoms,
      treatmentOutcome,
    });

    await newTreatment.save();

    const treatment = await PatientTreatment.findById(newTreatment._id)
      .populate("userId", "name email dob bloodGroup mobile profileUrl gender")
      .populate("doctorId", "name specialization signatureUrl")
      .populate("clinicId", "name address lat long fullAddress.postcode")
      .populate("transactionId", "txnId amount platformFee totalAmount paymentMethod methodRes")
      .populate("appointmentId", "appointmentNumber status appointmentDuration appointmentTime appointmentDate service");
    let fullData = {
      status: true,

      treatmentDetails: {
        medications: treatment.medications,
        notes: treatment.notes,
        followUpDate: treatment.followUpDate,
        diseaseName: treatment.diseaseName,
        symptoms: treatment.symptoms,
        testPrescribed: treatment.testPrescribed,
      },
      transactionDetails: treatment.transactionId,
      user: treatment.userId,
      doctor: treatment.doctorId,
      doctorId: treatment.doctorId._id,
      clinic: treatment.clinicId,
      appointment: treatment.appointmentId,
    };
    const emailContent = appointmentCompletedTemplate(fullData);
    await sendEmail(fullData.user.email, "Appointment Completed Successfully- Clinic Care", emailContent);
    await Appointment.findByIdAndUpdate(appointmentId, { status: "completed" }, { new: true });

    res.status(201).json({
      id: newTreatment._id,
      message: "Patient treatment added successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// reject

export const processRejectAppointmentByAppointmentId = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const activeDoctorId = req.user._id;

    const existingTreatment = await PatientTreatment.findOne({ appointmentId });
    if (existingTreatment) {
      return res.status(400).json({ message: "Treatment already added for this appointment." });
    }

    const patientData = await Patient.findOne({ appointmentId: appointmentId });
    if (!patientData) {
      return res.status(404).json({ status: false, message: "No patient found with this appointment id" });
    }

    // Fetch appointment data
    const appointmentData = await Appointment.findById(appointmentId);
    if (!appointmentData) {
      return res.status(404).json({ status: false, message: "No Patient found with this appointment id" });
    }
    if (appointmentData.status == "rejected") {
      return res.status(400).json({ status: false, message: "This appointment is already rejected" });
    }

    const doctorId = appointmentData.doctorId;
    if (!doctorId.equals(activeDoctorId)) {
      return res.status(403).json({ message: "You do not have permission to add treatment for this appointment." });
    }

    const transactionData = await Transaction.findById(patientData.transactionId);
    if (!transactionData) {
      return res.status(404).json({ status: false, message: "No Transaction found with this appointment id" });
    }

    // PhonePe refund API call setup
    const merchantTransactionId = transactionData.methodRes.data.merchantTransactionId;
    const saltKey = process.env.PHONE_PAY_SALT_KEY;
    const merchantId = process.env.PHONE_PAY_MERCHANT_ID;

    if (!merchantTransactionId) {
      return res.status(400).json({ status: false, error: "Missing Merchant Transaction Id" });
    }

    // const keyIndex = 1;
    // const string = `/pg/v1/status/${merchantId}/${merchantTransactionId}${saltKey}`;
    // const sha256 = crypto.createHash("sha256").update(string).digest("hex");
    // const checkSum = sha256 + "###" + keyIndex;

    // // Get transaction status from PhonePe (checking payment status)
    // const prod_URL = `https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/status/${merchantId}/${merchantTransactionId}`;
    // const options = {
    //   method: "get",
    //   url: prod_URL,
    //   headers: {
    //     accept: "application/json",
    //     "content-type": "application/json",
    //     "X-VERIFY": checkSum,
    //     "X-MERCHANT-ID": merchantId,
    //   },
    // };

    // const response = await axios(options);

    // if (!response.data.success) {
    //   return res.status(400).json({
    //     message: "Refund could not be processed due to payment failure",
    //     error: response.data,
    //   });
    // }

    // // Prepare refund request data for PhonePe API
    // const refundData = {
    //   merchantId: process.env.PHONE_PAY_MERCHANT_ID, // Merchant ID from environment variables
    //   transactionId: "T" + Date.now(), // Unique Transaction ID generated by merchant (timestamp-based)
    //   originalTransactionId: transactionData.methodRes.data.merchantTransactionId, // Merchant's original transaction ID
    //   providerReferenceId: transactionData.methodRes.data.paymentInstrument.pgTransactionId, // PhonePe's transaction ID for the original payment
    //   amount: transactionData.amount, // Amount to be refunded in paise (in your case, 1000500 means 1000500 paise or ₹10005)
    //   merchantOrderId: `OD${appointmentId}`, // Order ID for the transaction
    //   subMerchant: "DemoMerchant", // Optional field for sub-merchant, adjust as needed
    //   message: "Refund for cancelled order", // Message describing the refund reason
    // };

    // // PhonePe refund API URL
    // const refundUrl = "https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/refund";

    // // Refund API call options
    // const refundOptions = {
    //   method: "post",
    //   url: refundUrl,
    //   headers: {
    //     "Content-Type": "application/json",
    //     "X-VERIFY": checkSum,
    //     "X-MERCHANT-ID": merchantId,
    //   },
    //   data: refundData,
    // };

    // // Make the refund request to PhonePe
    // const refundResponse = await axios(refundOptions);

    // if (refundResponse.data.responseCode !== "SUCCESS") {
    //   return res.status(400).json({
    //     message: "Refund processing failed",
    //     error: refundResponse.data,
    //   });
    // }
    const treatment = await Patient.findOne({ appointmentId })
      .populate("userId", "name email dob bloodGroup mobile profileUrl gender")
      .populate("transactionId", "txnId amount platformFee totalAmount paymentMethod methodRes")
      .populate("appointmentId", "appointmentNumber status appointmentDuration appointmentTime appointmentDate service");

    const AppData = await Appointment.findById(appointmentId).populate("doctorId", "name specialization signatureUrl").populate("clinicId", "name address lat long fullAddress.postcode");

    let mailData = { treatment, AppData };

    const emailContent = appointmentRejectTemplate(mailData);
    await sendEmail(mailData.treatment.userId.email, "Appointment Rejected- Clinic Care", emailContent);
    await Appointment.findByIdAndUpdate(appointmentId, { status: "rejected" }, { new: true });

    // Send the response back with the refund details and appointment update status
    res.status(201).json({
      success: true,
      message: "Patient treatment rejected and refund processed successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// All appointment
export const getAllDetailedAppointmentsApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;

    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Base filter for all appointments by the doctor
    let filter = {
      doctorId,
    };

    // Query all appointments based on the filter with pagination
    const appointments = await Appointment.find(filter)
      .select("appointmentNumber appointmentDate appointmentTime service userId status")
      .populate({
        path: "userId",
        model: User,
        select: "name dob profileUrl _id",
      })
      .skip(skip)
      .limit(limit)
      .exec();

    // Sort appointments by appointmentDate and appointmentTime (latest appointments first)
    appointments.sort((a, b) => {
      const dateA = moment(a.appointmentDate + " " + a.appointmentTime, "YYYY-MM-DD h:mm:ss a");
      const dateB = moment(b.appointmentDate + " " + b.appointmentTime, "YYYY-MM-DD h:mm:ss a");
      return dateB - dateA; // Sort in descending order (latest first)
    });

    // Populate patient treatment data (diseaseName, symptoms, followUpDate, medications)
    const detailedAppointments = await Promise.all(
      appointments.map(async (appointment) => {
        const patientTreatment = await PatientTreatment.findOne({ appointmentId: appointment._id });

        return {
          appointmentId: appointment._id.toString(),
          appointmentNumber: appointment.appointmentNumber,
          appointmentDate: appointment.appointmentDate,
          appointmentTime: appointment.appointmentTime,
          userName: appointment.userId?.name,
          userDob: appointment.userId?.dob,
          userId: appointment.userId?._id,
          userProfileUrl: appointment.userId?.profileUrl,
          treatmentName: appointment.service?.treatmentName || "-",
          diseaseName: patientTreatment?.diseaseName || "-", // Default to "-" if diseaseName is not available
          symptoms: patientTreatment?.symptoms || "-", // Default to "-" if symptoms is not available
          followUpDate: patientTreatment?.followUpDate || "-", // Return followUpDate if available or default to "-"
          status: appointment.status,
          patientTreatmentId: patientTreatment?._id.toString() || "-", // Add PatientTreatment ID
          medications:
            patientTreatment?.medications?.map((med) => ({
              name: med.name,
              dose: med.dose,
              routine: med.routine,
              duration: med.duration,
            })) || [],
        };
      })
    );

    // Pagination logic
    const totalAppointments = await Appointment.countDocuments({ doctorId });
    const totalPages = Math.ceil(totalAppointments / limit);

    return res.status(200).json({
      success: true,
      message: "Appointments retrieved successfully.",
      data: detailedAppointments.length ? detailedAppointments : [],
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalAppointments,
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching detailed appointments: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching detailed appointments.",
      error: error.message,
    });
  }
});

export const searchDoctorAllAppointmentsApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let filter = {
      doctorId,
    };

    // If appointmentId is provided, filter by appointmentNumber
    if (req.query.appointmentId) {
      filter.appointmentNumber = req.query.appointmentId; // Search by appointmentNumber instead of _id
    }

    // Check if patientName is provided to search the user by name first
    if (req.query.patientName) {
      const user = await User.findOne({
        name: { $regex: req.query.patientName, $options: "i" }, // Case-insensitive regex search
      }).select("_id");

      // If user is found, add userId to filter
      if (user) {
        filter.userId = user._id;
      } else {
        // If no user found, return empty result
        return res.status(200).json({
          success: true,
          message: "No appointments found for the given patient name.",
          data: [],
        });
      }
    }

    // Additional filters based on appointmentDate and status
    if (req.query.appointmentDate) {
      filter.appointmentDate = req.query.appointmentDate;
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }

    // Query appointments based on the filter
    const appointments = await Appointment.find(filter)
      .select("appointmentNumber appointmentDate appointmentTime service userId status")
      .populate({
        path: "userId", // Populating the userId field to get patient details
        model: User,
        select: "name dob profileUrl",
      })
      .skip(skip)
      .limit(limit)
      .exec();

    // Sort appointments by appointmentDate and appointmentTime (latest first)
    appointments.sort((a, b) => {
      const dateA = moment(a.appointmentDate + " " + a.appointmentTime, "YYYY-MM-DD h:mm:ss a");
      const dateB = moment(b.appointmentDate + " " + b.appointmentTime, "YYYY-MM-DD h:mm:ss a");
      return dateB - dateA; // Sort in descending order (latest first)
    });

    // Create a detailed appointment list
    const detailedAppointments = await Promise.all(
      appointments.map(async (appointment) => {
        const patientTreatment = await PatientTreatment.findOne({ appointmentId: appointment._id });

        return {
          appointmentId: appointment._id.toString(),
          appointmentNumber: appointment.appointmentNumber,
          appointmentDate: appointment.appointmentDate,
          appointmentTime: appointment.appointmentTime,
          userName: appointment.userId?.name,
          userDob: appointment.userId?.dob,
          userProfileUrl: appointment.userId?.profileUrl,
          treatmentName: appointment.service?.treatmentName || "-",
          diseaseName: patientTreatment?.diseaseName || "-", // Default to "-" if diseaseName is not available
          symptoms: patientTreatment?.symptoms || "-", // Default to "-" if symptoms is not available
          followUpDate: patientTreatment?.followUpDate || "-", // Return followUpDate if available or default to "-"
          status: appointment.status,
          patientTreatmentId: patientTreatment?._id.toString() || "-", // Add PatientTreatment ID
          medications:
            patientTreatment?.medications?.map((med) => ({
              name: med.name,
              dose: med.dose,
              routine: med.routine,
              duration: med.duration,
            })) || [],
        };
      })
    );

    // Pagination logic
    const totalAppointments = await Appointment.countDocuments(filter); // Count based on the filter
    const totalPages = Math.ceil(totalAppointments / limit); // Calculate total pages

    return res.status(200).json({
      success: true,
      message: "Appointments retrieved successfully.",
      data: detailedAppointments.length ? detailedAppointments : [],
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalAppointments,
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error searching detailed appointments: ", error);
    return res.status(500).json({
      success: false,
      message: "Error searching detailed appointments.",
      error: error.message,
    });
  }
});

// View Appointment api
export const viewAppointmentApiByIdApi = asyncHandler(async (req, res) => {
  const { patientTreatmentId } = req.params;
  const activeDoctorId = req.user._id;
  try {
    const treatment = await PatientTreatment.findById(patientTreatmentId)
      .populate("userId", "name email dob bloodGroup mobile profileUrl gender")
      .populate("doctorId", "name specialization signatureUrl")
      .populate("clinicId", "name address lat long fullAddress.postcode")
      .populate("transactionId", "txnId amount platformFee totalAmount methodRes.data.responseCode")
      .populate("appointmentId", "appointmentNumber status appointmentDuration appointmentTime appointmentDate service");
    if (!treatment) {
      return res.status(404).json({ status: false, message: "Patient treatment not found" });
    }
    let owner = false;
    if (treatment.doctorId.equals(activeDoctorId)) {
      owner = true;
    } else {
      return res.status(404).json({ status: false, message: "You don't have permission to access this document" });
    }
    res.json({
      status: true,
      documentOwner: owner,
      treatmentDetails: {
        medications: treatment.medications,
        notes: treatment.notes,
        followUpDate: treatment.followUpDate,
        diseaseName: treatment.diseaseName,
        symptoms: treatment.symptoms,
        testPrescribed: treatment.testPrescribed,
      },
      transactionDetails: treatment.transactionId,
      user: treatment.userId,
      doctor: treatment.doctorId,
      clinic: treatment.clinicId,
      appointment: treatment.appointmentId,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// Patient Api
export const viewPatientDetailsByIdApi = asyncHandler(async (req, res) => {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit) || 5;

    // Fetch the patient data along with necessary populated fields
    const patient = await Patient.findOne({ userId })
      .populate("userId", "name email dob bloodGroup mobile profileUrl gender")
      .populate("transactionId", "txnId amount platformFee totalAmount methodRes.data.responseCode")
      .populate("appointmentId", "appointmentNumber status appointmentDuration appointmentTime appointmentDate service");

    if (!patient) {
      return res.status(404).json({ status: false, message: "Patient not found" });
    }

    // Fetch the patient's appointments
    const appointments = await Appointment.find({ userId: patient.userId._id }).populate("serviceId", "treatmentName specialty").populate("doctorId", "name specialization").exec();

    // Sort appointments by appointmentDate, then by time (PM first, then AM)
    const sortedAppointments = appointments
      .map((appointment) => {
        const [hour, minutePart] = appointment.appointmentTime.split(":");
        const [minute, period] = minutePart.split(" ");
        const hour24 = period === "pm" ? (parseInt(hour) % 12) + 12 : parseInt(hour) % 12;
        const timeInMinutes = hour24 * 60 + parseInt(minute); // Convert to minutes for sorting

        return {
          ...appointment.toObject(),
          appointmentTimeInMinutes: timeInMinutes,
          period: period.toLowerCase(), // store 'am' or 'pm' as lowercase
        };
      })
      .sort((a, b) => {
        if (a.appointmentDate === b.appointmentDate) {
          if (a.period === b.period) {
            return a.appointmentTimeInMinutes - b.appointmentTimeInMinutes;
          }
          return a.period === "pm" ? -1 : 1; // PM comes before AM
        }
        return new Date(b.appointmentDate) - new Date(a.appointmentDate); // Sort by appointment date
      });

    // Filter appointments to only include completed ones
    const completedAppointments = sortedAppointments.filter((appointment) => appointment.status === "completed");

    // Determine if we have more than the limit number of completed appointments
    const hasMore = completedAppointments.length > limit;

    // Apply the limit to the completed appointments
    const limitedCompletedAppointments = completedAppointments.slice(0, limit);

    // Fetch the medical history, including the patientTreatmentId and appointmentId
    const medicalHistory = await Promise.all(
      limitedCompletedAppointments.map(async (appointment) => {
        let treatmentNameOrDisease = appointment.serviceId.treatmentName;
        let patientTreatmentId = null; // Initialize with null

        const patientTreatment = await PatientTreatment.findOne({ appointmentId: appointment._id });

        if (patientTreatment) {
          treatmentNameOrDisease = patientTreatment.diseaseName || appointment.serviceId.treatmentName;
          patientTreatmentId = patientTreatment._id; // Include patientTreatmentId
        }

        // Return the appointment details along with treatment data
        return {
          appointmentId: appointment._id, // Add appointmentId here
          appointmentNumber: appointment.appointmentNumber,
          appointmentStatus: appointment.status,
          treatmentNameOrDisease,
          appointmentDate: appointment.appointmentDate,
          appointmentTime: appointment.appointmentTime,
          patientTreatmentId, // Add the treatment ID if available
        };
      })
    );

    return res.status(200).json({
      status: true,
      patient: {
        userId: patient.userId,
        transactionId: patient.transactionId,
        appointmentId: patient.appointmentId,
        medicalHistory, // Only completed appointments are included
        hasMore, // Reflects if there are more completed appointments
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ status: false, message: "Patient server error" });
  }
});

export const viewAppointmentApiByLowIdApi = asyncHandler(async (req, res) => {
  const { patientTreatmentId } = req.params;
  const activeDoctorId = req.user._id;

  try {
    const treatment = await PatientTreatment.findById(patientTreatmentId)
      .populate("userId", "name profileUrl")
      .populate("doctorId", "name specialization degree")
      .populate("clinicId", "name address lat long")
      .populate("appointmentId", "appointmentDate appointmentTime appointmentNumber status service");

    if (!treatment) {
      return res.status(404).json({ status: false, message: "Patient treatment not found" });
    }

    // Check if the logged-in doctor is the owner of the treatment document
    const owner = treatment.doctorId.equals(activeDoctorId);

    // Prepare response data with only the required fields
    res.json({
      status: true,
      documentOwner: owner,
      treatmentDetails: {
        medications: treatment.medications,
        notes: treatment.notes,
        followUpDate: treatment.followUpDate,
        diseaseName: treatment.diseaseName,
        symptoms: treatment.symptoms,
        testPrescribed: treatment.testPrescribed,
      },
      user: {
        name: treatment.userId.name,
        profileUrl: treatment.userId.profileUrl,
      },
      appointment: {
        date: treatment.appointmentId.appointmentDate,
        time: treatment.appointmentId.appointmentTime,
        number: treatment.appointmentId.appointmentNumber,
        status: treatment.appointmentId.status,
        service: treatment.appointmentId.service, // Include appointment service details
      },
      clinic: {
        id: treatment.clinicId._id, // Include clinicId
        name: treatment.clinicId.name,
        address: treatment.clinicId.address,
        lat: treatment.clinicId.lat,
        long: treatment.clinicId.long, // Include latitude and longitude
      },
      doctor: {
        id: treatment.doctorId._id, // Include doctorId
        name: treatment.doctorId.name,
        degree: treatment.doctorId.degree,
        specialization: treatment.doctorId.specialization,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// rejected Appointment
export const rejectedAppointmentByIdApi = asyncHandler(async (req, res) => {
  const { appointmentId } = req.params;

  try {
    // Find the appointment with the given appointmentId
    const appointment = await Appointment.findById(appointmentId)
      .populate("userId", "name profileUrl email gender mobile dob bloodGroup")
      .populate("doctorId", "name specialization")
      .populate("clinicId", "name address fullAddress.postcode")
      .populate("service", "treatmentName specialty");
    if (!appointment || appointment.status !== "rejected") {
      return res.status(404).json({ status: false, message: "Appointment not found or not rejected" });
    }
    let patientTreatment = await Patient.findOne({ appointmentId }).populate(
      "transactionId",
      "txnId methodRes.data.responseCode platformFee totalAmount methodRes.data.amount methodRes.data.merchantId paymentMethod methodRes.data.paymentInstrument.type"
    );

    // Prepare response data with all the required details
    res.json({
      status: true,
      user: {
        name: appointment.userId.name,
        profileUrl: appointment.userId.profileUrl,
        email: appointment.userId.email,
        gender: appointment.userId.gender,
        mobile: appointment.userId.mobile,
        dob: appointment.userId.dob,
        bloodGroup: appointment.userId.bloodGroup,
      },
      doctor: {
        name: appointment.doctorId.name,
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

// Transaction

export const getAllTransactionDetailsByDoctorApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;

    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Find all appointments for the doctor
    const appointments = await Appointment.find({ doctorId })
      .select("appointmentNumber appointmentDate appointmentTime service userId")
      .populate({
        path: "userId",
        model: User,
        select: "name profileUrl _id",
      })
      .skip(skip)
      .limit(limit)
      .exec();

    if (!appointments.length) {
      return res.status(404).json({
        success: false,
        message: "No appointments found for the doctor.",
      });
    }

    // Sort appointments based on appointmentDate and appointmentTime (latest first)
    appointments.sort((a, b) => {
      // Combine appointmentDate and appointmentTime to create a Date string for comparison
      const dateA = `${a.appointmentDate} ${a.appointmentTime}`;
      const dateB = `${b.appointmentDate} ${b.appointmentTime}`;

      return new Date(dateB) - new Date(dateA); // Sort in descending order (latest first)
    });

    // Process each appointment to fetch transaction details
    const transactions = await Promise.all(
      appointments.map(async (appointment) => {
        const patientTransaction = await Patient.findOne({
          appointmentId: appointment._id,
        }).populate({
          path: "transactionId",
          model: Transaction,
          select: "txnId amount",
        });

        if (patientTransaction) {
          return {
            transactionId: patientTransaction.transactionId._id.toString(),
            userName: appointment.userId.name,
            userProfileUrl: appointment.userId.profileUrl,
            appointmentDate: appointment.appointmentDate,
            appointmentTime: appointment.appointmentTime,
            appointmentNumber: appointment.appointmentNumber,
            txnId: patientTransaction.transactionId.txnId,
            amount: (patientTransaction.transactionId.amount / 100).toFixed(2), // Convert amount to decimal format
          };
        }
      })
    );

    // Filter out any undefined values (if a transaction was not found for an appointment)
    const detailedTransactions = transactions.filter(Boolean);

    // Pagination logic
    const totalAppointments = await Appointment.countDocuments({ doctorId });
    const totalPages = Math.ceil(totalAppointments / limit);

    return res.status(200).json({
      success: true,
      message: "Transactions retrieved successfully.",
      data: detailedTransactions.length ? detailedTransactions : [],
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalAppointments,
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error fetching transactions: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching transaction details.",
      error: error.message,
    });
  }
});

export const searchTransactionDetailsApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;

    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let filter = { doctorId };

    // Step 1: Filter by appointmentNumber (if provided)
    if (req.query.appointmentNumber) {
      filter["appointmentNumber"] = parseInt(req.query.appointmentNumber);
    }

    // Step 2: Filter by patientName (if provided)
    if (req.query.patientName) {
      const user = await User.findOne({
        name: { $regex: req.query.patientName, $options: "i" }, // Case-insensitive search for name
      }).select("_id");

      if (user) {
        filter.userId = user._id;
      } else {
        return res.status(200).json({
          success: true,
          message: "No transactions found for the given patient name.",
          data: [],
          pagination: {
            currentPage: page,
            totalPages: 1,
            totalRecords: 0,
            limit: limit,
            hasPrevPage: false,
            hasNextPage: false,
          },
        });
      }
    }

    // Step 3: Filter by appointmentDate (if provided)
    if (req.query.appointmentDate) {
      filter["appointmentDate"] = req.query.appointmentDate; // Match exact date
    }

    // Step 4: Case-insensitive filter for txnId (if provided) for transactions
    let txnFilter = {};
    if (req.query.txnId) {
      txnFilter["txnId"] = { $regex: new RegExp(req.query.txnId, "i") }; // Case-insensitive txnId search
    }

    // Fetch the filtered appointments
    const appointments = await Appointment.find(filter).skip(skip).limit(limit).select("_id appointmentNumber appointmentDate appointmentTime");

    // Step 5: Now filter transactions using the txnFilter and appointments
    const transactions = await Transaction.find({ ...txnFilter, appointmentId: { $in: appointments.map((a) => a._id) } });

    // Fetch corresponding user details for each transaction
    const users = await Promise.all(transactions.map((transaction) => User.findById(transaction.userId)));

    const transactionDetails = transactions.map((transaction, index) => ({
      transactionId: transaction._id,
      userName: users[index].name,
      userProfileUrl: users[index].profileUrl,
      appointmentDate: appointments.find((a) => a._id.toString() === transaction.appointmentId.toString()).appointmentDate,
      appointmentTime: appointments.find((a) => a._id.toString() === transaction.appointmentId.toString()).appointmentTime,
      appointmentNumber: appointments.find((a) => a._id.toString() === transaction.appointmentId.toString()).appointmentNumber,
      txnId: transaction.txnId,
      amount: transaction.amount.toFixed(2),
    }));

    return res.status(200).json({
      success: true,
      message: "Transactions retrieved successfully.",
      data: transactionDetails,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(transactions.length / limit), // Pagination total pages based on transactions length
        totalRecords: transactions.length, // Total records will be the filtered transaction length
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page * limit < transactions.length, // Check if next page exists
      },
    });
  } catch (error) {
    console.error("Error searching transactions: ", error);
    return res.status(500).json({
      success: false,
      message: "Error searching transaction details.",
      error: error.message,
    });
  }
});

export const getTransactionByIdApi = asyncHandler(async (req, res) => {
  try {
    const { transactionId } = req.params;

    // Fetch the transaction by ID
    const transaction = await Transaction.findById(transactionId);

    // Check if the transaction exists
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    // Prepare the response data with the necessary fields
    const transactionDetails = {
      paymentMethod: transaction.paymentMethod,
      txnId: transaction.txnId,
      platformFee: transaction.platformFee,
      totalAmount: transaction.totalAmount,
      transactionId: transaction._id,
      methodRes: {
        message: transaction.methodRes.message,
        data: {
          merchantId: transaction.methodRes.data.merchantId,
          merchantTransactionId: transaction.methodRes.data.merchantTransactionId,
          amount: transaction.methodRes.data.amount,
          state: transaction.methodRes.data.state,
          responseCode: transaction.methodRes.data.responseCode,
          paymentInstrument: {
            type: transaction.methodRes.data.paymentInstrument.type,
            cardType: transaction.methodRes.data.paymentInstrument.cardType,
            pgTransactionId: transaction.methodRes.data.paymentInstrument.pgTransactionId,
            brn: transaction.methodRes.data.paymentInstrument.brn,
          },
        },
      },
    };

    // Return the filtered data in the response
    return res.status(200).json({
      success: true,
      message: "Transaction retrieved successfully",
      data: transactionDetails,
    });
  } catch (error) {
    console.error("Error fetching transaction:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching transaction details",
      error: error.message,
    });
  }
});

// Patient

export const searchUserInDoctorApi = asyncHandler(async (req, res) => {
  try {
    const searchQuery = req.query.search;

    if (!searchQuery) {
      return res.status(400).json({ message: "Search query is required" });
    }

    const users = await User.find({
      $or: [{ name: { $regex: searchQuery, $options: "i" } }, { email: { $regex: searchQuery, $options: "i" } }, { mobile: { $regex: searchQuery, $options: "i" } }],
    })
      .select("name email mobile profileUrl _id")
      .limit(5); // Limit results to a maximum of 5

    if (users.length === 0) {
      return res.status(200).json({ status: true, message: "No users found" });
    }

    res.json({
      status: true,
      data: users.map((user) => ({
        userId: user._id,
        profileUrl: user.profileUrl,
        name: user.name,
        email: user.email,
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

export const getPatientDetailsApi = asyncHandler(async (req, res) => {
  try {
    const { userId } = req.params;
    const doctorId = req.user._id;

    // Fetch user details
    const userData = await User.findById(userId).select("name email mobile bloodGroup dob");

    if (!userData) {
      return res.status(404).json({ message: "User not found" });
    }

    const userTimeZone = "Asia/Kolkata";

    const age = moment.tz(userData.dob, userTimeZone).fromNow(true).split(" ")[0];

    const serviceData = await Service.find({ doctorId }).select("treatmentName _id fees clinicId");

    if (!serviceData) {
      return res.status(404).json({ message: "Service d ata not found" });
    }

    const clinicData = await Clinic.find({ doctorId }).select("_id name");

    if (!clinicData) {
      return res.status(404).json({ message: "Clinic data not found" });
    }

    const platformFee = await PlatformFee.find().select("fees");

    if (!platformFee) {
      return res.status(404).json({ message: "Platform fee data not found" });
    }

    res.json({
      status: true,
      data: {
        userData: { age, ...userData.toObject() },
        platformFee: platformFee,
        clinicData: clinicData,
        serviceData: serviceData,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Book Patient Appointment and send link

const convertToISTDate = (appointmentDate, appointmentTime) => {
  const dateParts = appointmentDate.split("-"); // Split the appointmentDate into [year, month, day]
  const [time, modifier] = appointmentTime.split(" "); // Split the time and AM/PM modifier
  let [hours, minutes] = time.split(":").map(Number); // Extract hours and minutes from the time

  // Adjust the time based on AM/PM
  if (modifier === "PM" && hours !== 12) hours += 12; // Convert PM times to 24-hour format
  if (modifier === "AM" && hours === 12) hours = 0; // Convert 12 AM to 00 hours (midnight)

  // Create a Date object in UTC (will be adjusted later)
  let appointmentDateTime = new Date(
    Date.UTC(
      dateParts[0], // Year
      dateParts[1] - 1, // Month (0-based)
      dateParts[2], // Day
      hours, // Hour (in 24-hour format)
      minutes // Minute
    )
  );

  // Convert UTC time to IST (UTC +5:30)
  const IST_OFFSET = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds
  appointmentDateTime = new Date(appointmentDateTime.getTime() + IST_OFFSET);

  return appointmentDateTime;
};

// payment link method

export const bookPatientAppointmentTempApi = async (req, res) => {
  const { appointmentData, appointmentTime, serviceId, userId } = req.body;
  const doctorId = req.user._id;

  if (!appointmentData || !appointmentTime || !serviceId || !userId) {
    return res.status(400).json({ status: false, error: "Missing required fields" });
  }

  try {
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ status: false, error: "Service not found" });
    }
    if (!service.doctorId.equals(doctorId)) {
      return res.status(404).json({ status: false, error: "You don't have permission to add this service." });
    }

    const { clinicId, duration, limit = 3 } = service;
    const clinic = await Clinic.findById(clinicId);
    if (!clinic) return res.status(404).json({ status: false, error: "Clinic not found" });

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(404).json({ status: false, error: "Doctor not found" });

    const platformFeeData = await PlatformFee.findOne().sort({ createdAt: -1 }).limit(1);
    if (!platformFeeData) return res.status(404).json({ status: false, error: "Platform fee not found" });
    const platformFee = platformFeeData.fees;

    const dateObj = new Date(appointmentData);
    const dayOfWeek = dateObj.toLocaleString("en-US", { weekday: "long" }).toLowerCase();
    const clinicDay = clinic.day.find((day) => day.name.toLowerCase() === dayOfWeek);

    if (!clinicDay || clinicDay.status !== "open") {
      return res.status(400).json({ status: false, message: "Clinic is closed on the selected date" });
    }

    const startTime = new Date(`${appointmentData} ${clinicDay.openingTime}`);
    const endTime = new Date(`${appointmentData} ${clinicDay.closingTime}`);
    const appointmentTimeObj = new Date(`${appointmentData} ${appointmentTime.toLowerCase()}`);

    if (appointmentTimeObj < startTime || appointmentTimeObj > endTime) {
      return res.status(400).json({ status: false, message: "Selected time is outside clinic's operating hours" });
    }

    const existingAppointments = await Appointment.find({
      clinicId,
      serviceId,
      appointmentDate: appointmentData,
      appointmentTime: appointmentTime.toLowerCase(),
    });

    const appointmentCheck = await Appointment.findOne({
      clinicId,
      serviceId,
      userId,
      appointmentDate: appointmentData,
      appointmentTime: appointmentTime.toLowerCase(),
    });
    if (appointmentCheck) {
      return res.status(400).json({ status: false, message: "This service is already booked for this date and time by you for this user" });
    }

    const appointmentDataToSave = {
      userId,
      clinicId,
      doctorId,
      serviceId,
      service: {
        treatmentName: service.treatmentName,
        fees: service.fees,
        duration: service.duration,
        specialty: service.specialty,
        platformFee,
      },
      appointmentDate: appointmentData,
      appointmentTime: appointmentTime.toLowerCase(),
      appointmentDuration: duration,
      status: "pending",
      appointmentTimeFormat: convertToISTDate(appointmentData, appointmentTime),
    };

    let appointment = await PatientTreatmentTemp.findOne({ doctorId });

    if (appointment) {
      Object.assign(appointment, appointmentDataToSave);
    } else {
      appointment = new PatientTreatmentTemp(appointmentDataToSave);
    }

    const { followUpDate, notes, testPrescribed, diseaseName, symptoms, treatmentOutcome, medications } = req.body;
    if (!diseaseName || !symptoms || !medications || medications.length === 0) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    appointment.followUpDate = followUpDate;
    appointment.notes = notes;
    appointment.diseaseName = diseaseName;
    appointment.symptoms = symptoms;
    appointment.treatmentOutcome = treatmentOutcome;
    appointment.testPrescribed = testPrescribed;
    appointment.medications = medications;

    await appointment.save();

    // Trigger the payment process
    return createPaymentSendApi(res, appointment, platformFee);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, message: "An error occurred while booking the appointment" });
  }
};

// check status of payment
export const checkBookAppointmentPaymentStatusApi = asyncHandler(async (req, res) => {
  try {
    const { transactionId } = req.params;

    if (!transactionId) {
      return res.status(400).json({
        status: false,
        message: "Transaction ID is required.",
      });
    }

    // Find the transaction and populate related fields
    const findTransaction = await Transaction.findOne({ txnId: transactionId })
      .populate({
        path: "appointmentId",
        select: "appointmentDate appointmentTime service",
      })
      .populate({
        path: "userId",
        select: "name profileUrl",
      });
    if (findTransaction) {
      // return patient treatment id
      const patientTreatment = await PatientTreatment.findOne({ transactionId: findTransaction._id }).select("_id");
      const responseData = {
        appointmentId: findTransaction.appointmentId,
        user: findTransaction.userId,
        patientTreatmentId: patientTreatment,
        TransactionData: {
          txnId: findTransaction.txnId,
          amountReceived: findTransaction.amount,
          status: findTransaction.methodRes.data.responseCode,
          paymentType: findTransaction.methodRes.data.paymentInstrument.type,
        },
      };

      return res.json({
        status: true,
        data: true,
        transactionDetails: responseData,
        message: "Transaction found for the given Txn ID.",
      });
    } else {
      return res.json({
        status: true,
        data: null,
        message: "No transaction found for the given Txn ID.",
      });
    }
  } catch (error) {
    console.error("Error while checking payment status:", error);
    return res.status(500).json({
      status: false,
      error: "An error occurred while checking the payment status.",
    });
  }
});

// return doctor all patient
export const activeDoctorPatientListApi = asyncHandler(async (req, res) => {
  try {
    let doctorId = req.user._id;

    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Fetch patient data with pagination
    const patientData = await PatientTreatment.find({ doctorId }).populate("userId", "name profileUrl email mobile dob").sort({ createdAt: -1 }); // Sort by latest appointment

    // Create a map to store unique patients based on userId
    const uniquePatientsMap = new Map();

    patientData.forEach((appointment) => {
      const userId = appointment.userId._id.toString();

      // If the patient is not already in the map, add them
      if (!uniquePatientsMap.has(userId)) {
        uniquePatientsMap.set(userId, {
          userId: appointment.userId._id,
          appointmentNumber: appointment.appointmentId, // Assuming appointmentId is the appointment number
          userName: appointment.userId.name,
          userProfileUrl: appointment.userId.profileUrl,
          email: appointment.userId.email,
          mobile: appointment.userId.mobile,
          dob: appointment.userId.dob,
          lastAppointmentDate: appointment.createdAt, // Or use appointmentDate if more accurate
        });
      }
    });

    // Convert the map values to an array
    const uniquePatients = Array.from(uniquePatientsMap.values());

    // Apply pagination to the unique patients
    const paginatedPatients = uniquePatients.slice(skip, skip + limit);

    // Calculate the total number of unique patients for pagination metadata
    const totalUniquePatients = uniquePatients.length;

    // Calculate total pages based on the count of unique patients
    const totalPages = Math.ceil(totalUniquePatients / limit);

    // Return the response with pagination metadata
    return res.status(200).json({
      status: true,
      data: paginatedPatients,
      pagination: {
        currentPage: page,
        totalPages: totalPages,
        totalRecords: totalUniquePatients, // Total unique patients count
        limit: limit,
        hasPrevPage: page > 1,
        hasNextPage: page < totalPages,
      },
    });
  } catch (error) {
    console.error("Error while fetching active patient list:", error);
    return res.status(500).json({
      status: false,
      error: "An error occurred while fetching the active patient list.",
    });
  }
});

export const viewPatientDetailsByMeDoctorIdApi = asyncHandler(async (req, res) => {
  try {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit) || 5;

    // Fetch the patient data along with necessary populated fields
    const patient = await Patient.findOne({ userId })
      .populate("userId", "name email dob bloodGroup mobile profileUrl gender")
      .populate("transactionId", "txnId amount platformFee totalAmount methodRes.data.responseCode")
      .populate("appointmentId", "appointmentNumber status appointmentDuration appointmentTime appointmentDate service");

    if (!patient) {
      return res.status(404).json({ status: false, message: "Patient not found" });
    }

    // Fetch the patient's appointments only for the active doctor (using req.user._id)
    const appointments = await Appointment.find({ userId: patient.userId._id, doctorId: req.user._id }) // Filter by activeDoctorId
      .populate("serviceId", "treatmentName specialty")
      .populate("doctorId", "name specialization")
      .exec();

    // Sort appointments by appointmentDate, then by time (PM first, then AM)
    const sortedAppointments = appointments
      .map((appointment) => {
        const [hour, minutePart] = appointment.appointmentTime.split(":");
        const [minute, period] = minutePart.split(" ");
        const hour24 = period === "pm" ? (parseInt(hour) % 12) + 12 : parseInt(hour) % 12;
        const timeInMinutes = hour24 * 60 + parseInt(minute); // Convert to minutes for sorting

        return {
          ...appointment.toObject(),
          appointmentTimeInMinutes: timeInMinutes,
          period: period.toLowerCase(), // store 'am' or 'pm' as lowercase
        };
      })
      .sort((a, b) => {
        if (a.appointmentDate === b.appointmentDate) {
          if (a.period === b.period) {
            return a.appointmentTimeInMinutes - b.appointmentTimeInMinutes;
          }
          return a.period === "pm" ? -1 : 1; // PM comes before AM
        }
        return new Date(b.appointmentDate) - new Date(a.appointmentDate); // Sort by appointment date
      });

    // Filter appointments to only include completed ones
    const completedAppointments = sortedAppointments.filter((appointment) => appointment.status === "completed");

    // Determine if we have more than the limit number of completed appointments
    const hasMore = completedAppointments.length > limit;

    // Apply the limit to the completed appointments
    const limitedCompletedAppointments = completedAppointments.slice(0, limit);

    // Fetch the medical history, including the patientTreatmentId and appointmentId
    const medicalHistory = await Promise.all(
      limitedCompletedAppointments.map(async (appointment) => {
        let treatmentNameOrDisease = appointment.serviceId.treatmentName;
        let patientTreatmentId = null; // Initialize with null

        const patientTreatment = await PatientTreatment.findOne({ appointmentId: appointment._id });

        if (patientTreatment) {
          treatmentNameOrDisease = patientTreatment.diseaseName || appointment.serviceId.treatmentName;
          patientTreatmentId = patientTreatment._id; // Include patientTreatmentId
        }

        // Return the appointment details along with treatment data
        return {
          appointmentId: appointment._id, // Add appointmentId here
          appointmentNumber: appointment.appointmentNumber,
          appointmentStatus: appointment.status,
          treatmentNameOrDisease,
          appointmentDate: appointment.appointmentDate,
          appointmentTime: appointment.appointmentTime,
          patientTreatmentId, // Add the treatment ID if available
        };
      })
    );

    return res.status(200).json({
      status: true,
      patient: {
        userId: patient.userId,
        transactionId: patient.transactionId,
        appointmentId: patient.appointmentId,
        medicalHistory, // Only completed appointments are included
        hasMore, // Reflects if there are more completed appointments
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ status: false, message: "Patient server error" });
  }
});

// search patient list

export const searchPatientDetailsByDoctorIdApi = asyncHandler(async (req, res) => {
  try {
    const { patientName, patientEmail, patientMobile, AppointmentDate, limit, page } = req.query;
    const doctorId = req.user._id; // The current authenticated doctor

    const pageSize = parseInt(limit) || 10; // Default limit is 10
    const currentPage = parseInt(page) || 1; // Default page is 1

    // Step 1: Fetch all appointments for the given doctor
    const appointments = await Appointment.find({ doctorId })
      .populate("userId", "name email mobile profileUrl dob") // Populate patient data
      .populate("serviceId", "treatmentName specialty") // Populate service data
      .exec();

    if (appointments.length === 0) {
      return res.status(404).json({ status: false, message: "No appointments found for this doctor" });
    }

    // Step 2: Apply search filters
    let filteredAppointments = appointments;

    // Filter by patient email, name, or mobile (if provided)
    if (patientEmail) {
      filteredAppointments = filteredAppointments.filter((appointment) => appointment.userId.email.toLowerCase().includes(patientEmail.toLowerCase()));
    }

    if (patientName) {
      filteredAppointments = filteredAppointments.filter((appointment) => appointment.userId.name.toLowerCase().includes(patientName.toLowerCase()));
    }

    if (patientMobile) {
      filteredAppointments = filteredAppointments.filter((appointment) => appointment.userId.mobile.includes(patientMobile));
    }

    // Filter by appointment date (if provided)
    if (AppointmentDate) {
      filteredAppointments = filteredAppointments.filter((appointment) => appointment.appointmentDate === AppointmentDate);
    }

    // Step 3: Remove duplicate patients based on `userId`
    const uniqueAppointments = [...new Map(filteredAppointments.map((item) => [item.userId._id, item])).values()];

    // Step 4: Pagination Logic
    const totalRecords = uniqueAppointments.length;
    const totalPages = Math.ceil(totalRecords / pageSize);
    const offset = (currentPage - 1) * pageSize;
    const paginatedAppointments = uniqueAppointments.slice(offset, offset + pageSize);

    // Step 5: Prepare the response data
    const patientData = paginatedAppointments.map((appointment) => ({
      userId: appointment.userId._id, // Patient ID
      appointmentNumber: appointment._id, // Appointment ID
      userName: appointment.userId.name, // Patient name
      userProfileUrl: appointment.userId.profileUrl, // Patient profile image URL
      email: appointment.userId.email, // Patient email
      mobile: appointment.userId.mobile, // Patient mobile number
      dob: appointment.userId.dob, // Patient date of birth
      lastAppointmentDate: appointment.appointmentDate, // Last appointment date
    }));

    // Step 6: Return the response with pagination details
    return res.status(200).json({
      status: true,
      data: patientData, // List of unique filtered patients
      pagination: {
        currentPage: currentPage,
        totalPages: totalPages,
        totalRecords: totalRecords,
        limit: pageSize,
        hasPrevPage: currentPage > 1,
        hasNextPage: currentPage < totalPages,
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ status: false, message: "Error fetching patient data" });
  }
});
