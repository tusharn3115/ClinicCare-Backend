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
        message: "Your application is already submitted for verification. You cannot upload files until admin approves.",
      });
    }

    if (applicationStatus === "completed") {
      return res.status(403).json({
        success: false,
        message: "Your application is already completed. Please contact the admin to make any file changes.",
      });
    }

    if (applicationStatus === "rejected") {
      // Delete previous uploaded files on Cloudinary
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

    // Loop through uploaded files and upload to Cloudinary
    for (const field in uploadedFiles) {
      uploadedFiles[field].forEach(async (file) => {
        const localFilePath = file.path;
        console.log("Checking file existence at: ", localFilePath);

        // Check if the file exists before processing
        if (fs.existsSync(localFilePath)) {
          try {
            // Upload the file to Cloudinary
            const uploadResponse = await uploadOnCloudinary(localFilePath);

            // Check the response from Cloudinary
            if (uploadResponse.statusCode !== 200) {
              return res.status(uploadResponse.statusCode).json({
                success: false,
                message: uploadResponse.message,
              });
            }

            // Store the uploaded file's URL in the corresponding field
            switch (field) {
              case "profileUrl":
                updatedData.profileUrl = uploadResponse.data.secure_url;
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

            // Remove the local file after successful upload
            if (fs.existsSync(localFilePath)) {
              fs.unlinkSync(localFilePath);
              console.log("Local file removed: ", localFilePath);
            }
          } catch (error) {
            console.error("Error during Cloudinary upload or file removal: ", error);
            throw new Error("Failed to upload file.");
          }
        } else {
          console.error("File not found at: ", localFilePath);
          return res.status(404).json({
            success: false,
            message: `File not found: ${localFilePath}`,
          });
        }
      });
    }

    // Update the doctor's document with the new file URLs and status
    const updatedDoctor = await Doctor.findByIdAndUpdate(
      doctorId,
      { ...updatedData, applicationStatus: "submitted" },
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
    // Cleanup any leftover files in the 'public/temp/' directory
    for (const field in uploadedFiles) {
      if (uploadedFiles[field]) {
        uploadedFiles[field].forEach((file) => {
          const localFilePath = file.path;
          if (fs.existsSync(localFilePath)) {
            try {
              fs.unlinkSync(localFilePath);
              console.log("Cleaned up file in finally block: ", localFilePath);
            } catch (error) {
              console.error("Error removing file in finally block: ", error);
            }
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

// add clinic [phase 1]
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
      doctorId, //for all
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
    await clinic.save();

    return res.status(201).json({
      status: 200,
      message: "Clinic working days successfully added",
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

    // Collect uploaded file paths
    const clinicPhotosFiles = req.files["clinicPhotos"] || [];
    const workPhotosFiles = req.files["workPhotos"] || [];

    // Prepare promises for uploading to Cloudinary
    const uploadPromises = [];

    // Upload clinic photos to Cloudinary
    for (const file of clinicPhotosFiles) {
      const localFilePath = file.path; // Get the path of the uploaded file
      uploadedFiles.clinicPhotos.push(localFilePath); // Track uploaded file path

      const uploadPromise = uploadOnCloudinary(localFilePath).then((uploadResponse) => {
        if (uploadResponse.statusCode === 200) {
          return uploadResponse.data.secure_url;
        } else {
          throw new Error(uploadResponse.message);
        }
      });
      uploadPromises.push(uploadPromise);
    }

    // Upload work photos to Cloudinary
    for (const file of workPhotosFiles) {
      const localFilePath = file.path; // Get the path of the uploaded file
      uploadedFiles.workPhotos.push(localFilePath); // Track uploaded file path

      const uploadPromise = uploadOnCloudinary(localFilePath).then((uploadResponse) => {
        if (uploadResponse.statusCode === 200) {
          return uploadResponse.data.secure_url; // Return the URL
        } else {
          throw new Error(uploadResponse.message);
        }
      });
      uploadPromises.push(uploadPromise);
    }

    // Wait for all uploads to complete and get the URLs
    const uploadedUrls = await Promise.all(uploadPromises);

    // Separate the URLs into clinic and work photos
    const [uploadedClinicPhotos, uploadedWorkPhotos] = [uploadedUrls.slice(0, clinicPhotosFiles.length), uploadedUrls.slice(clinicPhotosFiles.length)];

    // Update clinic photos
    if (uploadedClinicPhotos.length > 0) {
      clinic.clinicPhotos.push(...uploadedClinicPhotos);
    }
    if (uploadedWorkPhotos.length > 0) {
      clinic.workPhotos.push(...uploadedWorkPhotos);
    }

    // Save the updated clinic document
    await clinic.save();

    // Now delete all local files after successful upload
    try {
      for (const filePath of [...uploadedFiles.clinicPhotos, ...uploadedFiles.workPhotos]) {
        await fs.unlink(filePath);
      }
    } catch (err) {
      console.error("Error deleting files after upload:", err);
    }

    return res.status(200).json({
      success: true,
      message: "Clinic photos and work photos uploaded successfully",
      clinicPhotos: clinic.clinicPhotos,
      workPhotos: clinic.workPhotos,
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

    // Save the updated clinic document
    await clinic.save();

    return res.status(200).json({
      success: true,
      message: "Photo deleted successfully.",
      clinicPhotos: clinic.clinicPhotos,
      workPhotos: clinic.workPhotos,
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

    const clinics = await Clinic.find({ doctorId });

    // Check if any clinics were found
    if (clinics.length === 0) {
      return res.status(200).json({
        success: false,
        message: "No clinics found for this doctor.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Clinics retrieved successfully.",
      clinics,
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
