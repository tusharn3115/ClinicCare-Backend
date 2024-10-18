import bcrypt from "bcryptjs";
import Doctor from "../models/Doctor.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";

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