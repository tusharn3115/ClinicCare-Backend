import Doctor from "../models/Doctor.model.js";
import Clinic from "../models/Clinic.model.js";
import Appointment from "../models/Appointment.model.js";
import Patient from "../models/Patient.model.js";
import User from "../models/User.model.js";

import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary } from "../utils/Cloudinary.js";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});
import Service from "../models/Services.model.js";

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

const convertToMinutes = (time12h) => {
  const [time, modifier] = time12h.split(" "); // Split into time and modifier (AM/PM)
  let [hours, minutes] = time.split(":").map(Number); // Split into hours and minutes
  
  // Convert to 24-hour format internally
  if (modifier === "PM" && hours !== 12) hours += 12;  // PM handling (except for 12 PM)
  if (modifier === "AM" && hours === 12) hours = 0;    // Convert 12 AM to 0 hours (midnight)
  
  return hours * 60 + minutes;  // Return total minutes since midnight
};

export const getDetailedAppointmentsApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.user._id;
    const today = new Date().toISOString().split("T")[0]; // Get today's date in YYYY-MM-DD format
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const type = req.query.type?.trim(); // Get and trim type from query

    // Base filter for today's appointments by the doctor
    let filter = {
      doctorId,
      appointmentDate: today, // Only consider today's appointments
    };

    // Get the current time in IST (Asia/Kolkata timezone)
    const currentTimeInIST = new Date().toLocaleTimeString("en-IN", { hour12: true, timeZone: "Asia/Kolkata" });
    const currentTimeInMinutes = convertToMinutes(currentTimeInIST);

    // Status filtering based on the 'type' query parameter
    if (type === "completed") {
      filter.status = "completed";
    } else if (type === "pending") {
      filter.status = "pending";
    } else if (type === "rejected") {
      filter.status = "rejected";
    }

    // Handle "delayed" type - this will be handled in filtering, not the status filter
    if (type === "delayed") {
      filter.status = "pending"; // Ensure we only look at pending appointments
    } else if (type === "all") {
      delete filter.status; // Remove status filter to fetch all statuses
    }

    // Query appointments based on the filter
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
      .sort({ appointmentNumber: 1 })
      .skip(skip)
      .limit(limit)
      .exec();

    // Separate delayed appointments from pending ones
    const delayedAppointments = appointments.filter((appointment) => {
      const appointmentTimeInMinutes = convertToMinutes(appointment.appointmentTime);
      // If the appointment's time has already passed and it is still pending
      return appointmentTimeInMinutes < currentTimeInMinutes && appointment.status === "pending";
    });

    const pendingAppointments = appointments.filter((appointment) => {
      const appointmentTimeInMinutes = convertToMinutes(appointment.appointmentTime);
      // If the appointment is still in the future or its time is not passed yet
      return appointmentTimeInMinutes >= currentTimeInMinutes && appointment.status === "pending";
    });

    const completedAppointments = appointments.filter((appointment) => appointment.status === "completed");

    // Count appointments for each status
    const statusCountMap = {
      total: appointments.length, // Total number of appointments for today
      completed: completedAppointments.length,
      rejected: appointments.filter(appointment => appointment.status === "rejected").length,
      pending: pendingAppointments.length, // Exclude delayed ones from pending count
      delayed: delayedAppointments.length, // Count only those that are delayed
    };

    // Adjust the pending count to exclude delayed appointments
    statusCountMap.pending -= statusCountMap.delayed;

    const data = appointments.map((appointment) => ({
      appointmentId: appointment._id,
      appointmentNumber: appointment.appointmentNumber,
      userName: appointment.userId?.name,
      userDob: appointment.userId?.dob,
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
    const totalPages = Math.ceil(totalAppointments / limit);

    return res.status(200).json({
      success: true,
      message: "Appointments retrieved successfully.",
      data: data.length ? data : [],
      statusCounts: statusCountMap, // Include status counts in response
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





