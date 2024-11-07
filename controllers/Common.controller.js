import { sendOtpEmailCommon } from "../handlers/Common.handler.js";
import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import User from "../models/User.model.js";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { userVerificationTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";
import Service from "../models/Services.model.js";
import mongoose from "mongoose";
export const requestPasswordResetOtpApi = async (req, res) => {
  const { email } = req.body;

  try {
    // Check for Admin
    let user = await Admin.findOne({ email });
    let userType = "admin";

    if (!user) {
      // Check for Doctor
      user = await Doctor.findOne({ email });
      userType = "doctor";

      if (!user) {
        // Check for User
        user = await User.findOne({ email });
        userType = "user";

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "No user found with this email.",
          });
        }
      }
    }

    const now = new Date();
    const timeRemaining = user.expiredOtpAt - now;

    if (timeRemaining > 0) {
      const minutesRemaining = Math.ceil(timeRemaining / (60 * 1000));
      return res.status(400).json({
        success: false,
        message: `OTP was recently sent. Please wait ${minutesRemaining} minute(s) before requesting a new OTP.`,
      });
    }

    user.generateOtp(); // You can keep this method in your model
    await user.save();

    await sendOtpEmailCommon(user, "forget-password");

    return res.status(200).json({
      success: true,
      email: user.email,
      message: `OTP has been sent to your email for password reset.`,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};

export const resetPasswordApi = async (req, res) => {
  const { email, otp, password } = req.body;

  try {
    // Check for Admin
    let user = await Admin.findOne({ email });
    let userType = "admin";

    if (!user) {
      // Check for Doctor
      user = await Doctor.findOne({ email });
      userType = "doctor";

      if (!user) {
        // Check for User
        user = await User.findOne({ email });
        userType = "user";

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "No user found with this email.",
          });
        }
      }
    }

    if (!user.otp) {
      return res.status(400).json({
        success: false,
        message: "Please request an OTP to change your password.",
      });
    }

    const now = new Date();
    if (user.expiredOtpAt && now >= user.expiredOtpAt) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    // Verify OTP as string comparison
    if (user.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP.",
      });
    }

    // Check if the new password is the same as the old password
    const isSamePassword = await user.comparePassword(password);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from the old password.",
      });
    }

    // Hash the new password and update user info
    user.password = password; // Hash the new password
    user.otp = null; // Clear OTP after successful password reset
    user.expiredOtpAt = null; // Clear OTP expiration time
    await user.save();

    // Optionally, send a success email/notification after password reset
    await sendOtpEmailCommon(user, "reset-password-success");

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully.",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};

export const LoginApi = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  try {
    let user;
    let role;

    // Check for admin
    user = await Admin.findOne({ email });
    role = "admin";

    // If not admin, check for doctor
    if (!user) {
      user = await Doctor.findOne({ email });
      role = "doctor";

      if (user && user.status === false) {
        return res.status(403).json({
          success: false,
          message: "Your account is blocked by admin.",
        });
      }

      // If not doctor, check for user
      if (!user) {
        user = await User.findOne({ email });
        role = "user";

        if (user && user.status === false) {
          return res.status(403).json({
            success: false,
            message: "Your account is blocked by admin.",
          });
        }

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found with this email.",
          });
        }
      }
    }

    // Compare passwords
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid password.",
      });
    }

    // Handle case where the user is a regular user and not verified
    if (role === "user" && !user.isVerified) {
      // Generate verification token
      const verificationToken = user.generateVerificationToken();
      const verificationLink = `${process.env.FRONTEND_URL}/api/v1/user/verify-user-email?token=${verificationToken}`;

      // Prepare and send verification email
      const emailContent = userVerificationTemplate(user.name, verificationLink, verificationToken);
      await sendEmail(user.email, "Verify Your Email - Clinic Care", emailContent);

      return res.status(400).json({
        success: false,
        message: "Please check your email for account verification and verify your email.",
      });
    }

    // Handle OTP for admin
    if (role === "admin") {
      user.generateOtp(); // Generate OTP
      await user.save(); // Save the admin with the new OTP
      await sendOtpEmailCommon(user, "login-otp");

      return res.status(200).json({
        success: true,
        role: "admin",
        id: user._id,
        message: "OTP has been sent to your email for account login.",
        email: user.email,
      });
    } else {
      // Increment tokenVersion for doctor and user
      user.tokenVersion += 1; // Increment tokenVersion
      user.lastActiveAt = Date.now(); // Update last active time
      await user.save(); // Save the updated user

      // Generate new JWT with incremented tokenVersion
      const token = jwt.sign(
        {
          id: user._id,
          email: user.email,
          role: role,
          tokenVersion: user.tokenVersion, // Updated tokenVersion
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d" } // Token expiration
      );

      // Prepare response
      const response = {
        success: true,
        token, // Return the token
        id: user._id,
        email: user.email,
        role: role,
        message: `${role.charAt(0).toUpperCase() + role.slice(1)} logged in successfully`,
      };

      // Include isVerified if the user is a doctor
      if (role === "doctor") {
        response.isVerified = user.isVerified;
      }

      return res.status(200).json(response);
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
});

export const verifyOtpForLoginApi = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  try {
    const admin = await Admin.findOne({ email });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found with this email.",
      });
    }

    if (!admin.otp) {
      return res.status(400).json({
        success: false,
        message: "Please request a new OTP to log in to your account.",
      });
    }

    const now = new Date();
    if (admin.expiredOtpAt && now >= admin.expiredOtpAt) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new one.",
      });
    }

    // Compare the OTP as strings
    if (admin.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP.",
      });
    }

    // Reset activeDevice to 0 if it's currently 1 and update timestamps
    if (admin.activeDevice === 1) {
      admin.activeDevice = 0;
      admin.activeDeviceExpiresAt = now; // Set activeDevice to 0 immediately
    }

    // Now set activeDevice to 1 for the current session
    admin.activeDevice = 1;
    admin.lastActiveAt = now; // Update the last active time
    admin.activeDeviceExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // Set expiration time to 24 hours later

    admin.tokenVersion += 1; // Increment the token version

    // Set isVerified to true if not already verified
    if (!admin.isVerified) {
      admin.isVerified = true;
    }

    // Check and update isSuperAdmin based on conditions
    if (admin.permission === "all" && !admin.isSuperAdmin && !admin.isVerified) {
      admin.isSuperAdmin = true;
    }

    // Clear the OTP fields after successful verification
    admin.otp = null;
    admin.expiredOtpAt = null;

    // Create JWT token
    const token = jwt.sign(
      {
        id: admin._id,
        email: admin.email,
        mobile: admin.mobile,
        role: "admin",
        permission: admin.permission,
        tokenVersion: admin.tokenVersion,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" } // Token expires in 1 day
    );

    // Save the updated admin document
    await admin.save();

    // Return the token directly in the response
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      role: "admin",
      token,
      permission: admin.permission,
    });
  } catch (error) {
    console.error("Error in OTP verification:", error);
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
});

// our doctor
export const searchOurDoctorApi = asyncHandler(async (req, res) => {
  try {
    const { search } = req.params;

    // Create a case-insensitive regex from the search term if provided
    const regex = search ? new RegExp(search, "i") : null;

    // Fetch services and populate necessary fields (doctor and clinic)
    const services = await Service.find()
      .select("-createdAt -updatedAt")
      .populate({
        path: "clinicId",
        select: "name address city state country", // Clinic info
      })
      .populate({
        path: "doctorId",
        select: "name specialization experience profileUrl highlights hobbies", // Doctor info including highlights and hobbies
      })
      .limit(search ? 0 : 20) // Limit to 20 records if no search term is provided
      .exec();

    // A set to track unique doctors by their _id
    const seenDoctors = new Set();
    const filteredServices = [];

    // Filter the services to match the search term across all relevant fields if search is provided
    if (regex) {
      services.forEach((service) => {
        const clinic = service.clinicId || {};
        const doctor = service.doctorId || {};

        // Extract clinic and doctor details
        const clinicName = clinic.name || "";
        const clinicState = clinic.state || "";
        const clinicCity = clinic.city || "";
        const clinicCountry = clinic.country || "";
        const clinicAddress = clinic.address || "";

        const doctorName = doctor.name || "";
        const doctorExperience = doctor.experience || "";
        const doctorSpecialization = doctor.specialization || "";
        const doctorHighlights = doctor.highlights || [];
        const doctorHobbies = doctor.hobbies || [];

        const serviceTreatmentName = service.treatmentName || "";
        const serviceSpecialty = service.specialty || "";

        // Combine the relevant fields into one search string
        const combinedSearchString = `${clinicName} ${clinicState} ${clinicCity} ${clinicCountry} ${clinicAddress} ${doctorName} ${doctorExperience} ${doctorSpecialization} ${serviceTreatmentName} ${serviceSpecialty}`;

        // Check if the search term matches
        if (combinedSearchString.match(regex)) {
          // Check if this doctor has already been added (to avoid duplicates)
          if (!seenDoctors.has(doctor._id)) {
            // Add the doctor _id to the seen set and add the service to the results
            seenDoctors.add(doctor._id);
            filteredServices.push(service);
          }
        }
      });
    }

    // If no search was provided, return the first 20 records without filtering
    if (!regex) {
      return res.status(200).json({
        success: true,
        message: "20 Random services retrieved successfully.",
        data: services.map((service) => ({
          _id: service.doctorId._id,
          treatmentName: service.treatmentName,
          specialty: service.specialty,
          clinicInfo: [
            {
              name: service.clinicId.name,
              address: service.clinicId.address,
              state: service.clinicId.state,
              city: service.clinicId.city,
              country: service.clinicId.country,
            },
          ],
          doctorInfo: {
            name: service.doctorId.name,
            highlights: service.doctorId.highlights,
            hobbies: service.doctorId.hobbies,
            experience: service.doctorId.experience,
            specialization: service.doctorId.specialization,
            profileUrl: service.doctorId.profileUrl,
          },
        })),
      });
    }

    // If filtered services are empty after search
    if (filteredServices.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
        message: "No services found matching your search criteria.",
      });
    }

    // Return the filtered services with unique doctors in the desired format
    return res.status(200).json({
      success: true,
      message: "Services retrieved successfully.",
      data: filteredServices.map((service) => ({
        _id: service.doctorId._id,
        treatmentName: service.treatmentName,
        specialty: service.specialty,
        clinicInfo: [
          {
            name: service.clinicId.name,
            address: service.clinicId.address,
            state: service.clinicId.state,
            city: service.clinicId.city,
            country: service.clinicId.country,
          },
        ],
        doctorInfo: {
          name: service.doctorId.name,
          highlights: service.doctorId.highlights,
          hobbies: service.doctorId.hobbies,
          experience: service.doctorId.experience,
          specialization: service.doctorId.specialization,
          profileUrl: service.doctorId.profileUrl,
        },
      })),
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

export const getRandomOurDoctorApi = asyncHandler(async (req, res) => {
  try {
    // Fetch 20 random records from the Service collection
    const randomServices = await Service.aggregate([
      { $sample: { size: 20 } }, // Randomly select 20 records
      {
        $lookup: {
          from: "clinics", // Assuming the collection name for clinic is "clinics"
          localField: "clinicId", // Reference to clinicId field in Service
          foreignField: "_id", // Reference to _id field in the Clinic collection
          as: "clinicId", // Alias for the clinic data
        },
      },
      {
        $lookup: {
          from: "doctors", // Assuming the collection name for doctors is "doctors"
          localField: "doctorId", // Reference to doctorId field in Service
          foreignField: "_id", // Reference to _id field in the Doctor collection
          as: "doctorId", // Alias for the doctor data
        },
      },
      {
        $unwind: "$doctorId", // Unwind to work with individual doctor data
      },
      {
        $group: {
          _id: "$doctorId._id", // Group by unique doctorId
          treatmentName: { $first: "$treatmentName" },
          specialty: { $first: "$specialty" },
          clinicInfo: { $first: "$clinicId" }, // Take the first occurrence of the clinic data
          doctorInfo: { $first: "$doctorId" }, // Take the first occurrence of the doctor data
        },
      },
      {
        $project: {
          _id: 1,
          treatmentName: 1,
          specialty: 1,
          "clinicInfo.name": 1,
          "clinicInfo.address": 1,
          "clinicInfo.city": 1,
          "clinicInfo.state": 1,
          "clinicInfo.country": 1,
          "doctorInfo.name": 1,
          "doctorInfo.specialization": 1,
          "doctorInfo.experience": 1,
          "doctorInfo.profileUrl": 1,
          "doctorInfo.highlights": 1,
          "doctorInfo.hobbies": 1,
        },
      },
    ]);

    // Check if no random services were found
    if (randomServices.length === 0) {
      return res.status(200).json({
        success: false,
        message: "No random services found.",
        data: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "20 Random services retrieved successfully.",
      data: randomServices,
    });
  } catch (error) {
    console.error("Error fetching random services: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching random services.",
      error: error.message,
    });
  }
});

export const getDoctorServicesByIdApi = asyncHandler(async (req, res) => {
  try {
    const doctorId = req.params.id;

    // Fetch services based on the provided doctorId from the Service collection
    const doctorServices = await Service.aggregate([
      { $match: { doctorId: new mongoose.Types.ObjectId(doctorId) } },
      {
        $lookup: {
          from: "clinics", // Assuming the 'clinics' collection is used for clinic data
          localField: "clinicId", // Clinic ID in the service collection
          foreignField: "_id", // Clinic _id in the clinic collection
          as: "clinicInfo",
        },
      },
      {
        $lookup: {
          from: "doctors", // Assuming the 'doctors' collection is used for doctor data
          localField: "doctorId",
          foreignField: "_id",
          as: "doctorInfo",
        },
      },
      {
        $unwind: "$doctorInfo", // Unwinds the doctorInfo to make it easier to project later
      },
      {
        $group: {
          _id: "$doctorId",
          services: {
            $push: {
              serviceId: "$_id", // Include the service _id here
              treatmentName: "$treatmentName",
              specialty: "$specialty",
              fees: "$fees",
              description: "$description",
              duration: "$duration",
            },
          },
          clinicInfo: { $addToSet: "$clinicInfo" }, // Ensures unique clinics only
          doctorInfo: { $first: "$doctorInfo" },
        },
      },
      {
        $project: {
          _id: 1,
          services: 1,
          clinicInfo: {
            name: 1,
            address: 1,
            lat: 1,
            long: 1,
            city: 1,
            state: 1,
            country: 1,
            clinicPhotos: 1,
            workPhotos: 1,
            day: 1,
          },
          "doctorInfo.name": 1,
          "doctorInfo.specialization": 1,
          "doctorInfo.experience": 1,
          "doctorInfo.degree": 1,
          "doctorInfo.profileUrl": 1,
          "doctorInfo.highlights": 1,
          "doctorInfo.hobbies": 1,
        },
      },
    ]);

    // If there are no services found, we want to still return the clinics linked to this doctor.
    if (doctorServices.length === 0) {
      const clinics = await Clinic.aggregate([
        { $match: { doctorId: new mongoose.Types.ObjectId(doctorId) } },
        {
          $lookup: {
            from: "services",
            localField: "_id", // Match clinic _id with the clinicId in services
            foreignField: "clinicId",
            as: "associatedServices",
          },
        },
        {
          $project: {
            name: 1,
            address: 1,
            lat: 1,
            long: 1,
            city: 1,
            state: 1,
            country: 1,
            clinicPhotos: 1,
            workPhotos: 1,
            day: 1,
            associatedServices: { $size: "$associatedServices" }, // Add a field to show the number of services associated with each clinic
          },
        },
      ]);

      if (clinics.length === 0) {
        return res.status(404).json({
          success: false,
          message: "No clinics found for this doctor.",
          data: [],
        });
      }

      return res.status(200).json({
        success: true,
        message: "Clinics retrieved successfully with no associated services.",
        data: { clinics },
      });
    }

    return res.status(200).json({
      success: true,
      message: "Doctor services retrieved successfully.",
      data: doctorServices[0], // Return the doctor services including the clinic info
    });
  } catch (error) {
    console.error("Error fetching doctor services: ", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching doctor services.",
      error: error.message,
    });
  }
});
