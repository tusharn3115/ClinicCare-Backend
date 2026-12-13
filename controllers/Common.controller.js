import { sendOtpEmailCommon } from "../handlers/Common.handler.js";
import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import User from "../models/User.model.js";
import Appointment from "../models/Appointment.model.js";
import Clinic from "../models/Clinic.model.js";
import Transaction from "../models/Transaction.model.js";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { userVerificationTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";
import Service from "../models/Services.model.js";
import mongoose from "mongoose";
import Patient from "../models/Patient.model.js";
import Rating from "../models/Rating.model.js";
import moment from "moment-timezone";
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

    user.password = password; // Hash the new password
    user.otp = null; // Clear OTP after successful password reset
    user.expiredOtpAt = null; // Clear OTP expiration time
    await user.save();

    await sendOtpEmailCommon(user, "reset-password-success");

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully.",
    });
  } catch (error) {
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
      const backendUrl = (process.env.BACKEND_URL || "https://cliniccare-backend-wiuy.onrender.com").replace(/\/+$/, "");
      const verificationLink = `${backendUrl}/api/v1/user/verify-user-email?token=${verificationToken}`;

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
        select: "name specialization experience profileUrl highlights hobbies degree", // Doctor info including degree
      })
      .limit(search ? 0 : 20) // Limit to 20 records if no search term is provided
      .exec();

    // Fetch ratings for each doctor and calculate the average rating
    const ratings = await Rating.aggregate([{ $group: { _id: "$doctorId", avgRating: { $avg: "$rating" } } }]);

    // Convert ratings array to a map for easier access by doctorId
    const ratingMap = ratings.reduce((map, rating) => {
      map[rating._id.toString()] = rating.avgRating;
      return map;
    }, {});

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

            // Add average rating (or default to 5 if not found)
            const avgRating = ratingMap[doctor._id.toString()] || 5;

            filteredServices.push({
              ...service.toObject(), // Convert Mongoose document to plain object
              avgRating, // Add the calculated average rating to the service object
            });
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
          serviceId: service._id, // Add serviceId here
          _id: service.doctorId?._id,
          treatmentName: service.treatmentName,
          specialty: service.specialty,
          fees: service.fees,
          clinicInfo: [
            {
              name: service.clinicId?.name,
              address: service.clinicId?.address,
              state: service.clinicId?.state,
              city: service.clinicId?.city,
              country: service.clinicId?.country,
            },
          ],
          doctorInfo: {
            name: service.doctorId?.name,
            degree: service.doctorId?.degree,
            highlights: service.doctorId?.highlights,
            hobbies: service.doctorId?.hobbies,
            experience: service.doctorId?.experience,
            specialization: service.doctorId?.specialization,
            profileUrl: service.doctorId?.profileUrl,
          },
          avgRating: service.doctorId?._id ? (ratingMap[service.doctorId._id.toString()] || 5) : 5, // Include average rating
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
        serviceId: service._id, // Add serviceId here
        _id: service.doctorId?._id,
        treatmentName: service.treatmentName,
        specialty: service.specialty,
        fees: service.fees,
        clinicInfo: [
          {
            name: service.clinicId?.name,
            address: service.clinicId?.address,
            state: service.clinicId?.state,
            city: service.clinicId?.city,
            country: service.clinicId?.country,
          },
        ],
        doctorInfo: {
          name: service.doctorId?.name,
          degree: service.doctorId?.degree,
          highlights: service.doctorId?.highlights,
          hobbies: service.doctorId?.hobbies,
          experience: service.doctorId?.experience,
          specialization: service.doctorId?.specialization,
          profileUrl: service.doctorId?.profileUrl,
        },
        avgRating: service.avgRating, // Include average rating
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
        $lookup: {
          from: "ratings", // Assuming the collection name for ratings is "ratings"
          localField: "doctorId._id", // Reference to doctorId field in Doctor
          foreignField: "doctorId", // Reference to doctorId field in Ratings collection
          as: "ratings", // Alias for the ratings data
        },
      },
      {
        $addFields: {
          avgRating: {
            $cond: {
              if: { $eq: [{ $size: "$ratings" }, 0] }, // Check if there are no ratings
              then: 5, // Default rating is 5
              else: { $avg: "$ratings.rating" }, // Calculate the average rating
            },
          },
        },
      },
      {
        $group: {
          _id: "$doctorId._id", // Group by unique doctorId
          treatmentName: { $first: "$treatmentName" },
          specialty: { $first: "$specialty" },
          clinicInfo: { $first: "$clinicId" }, // Take the first occurrence of the clinic data
          doctorInfo: { $first: "$doctorId" }, // Take the first occurrence of the doctor data
          serviceId: { $first: "$_id" }, // Include the serviceId from the Service collection
          avgRating: { $first: "$avgRating" }, // Include the calculated average rating
        },
      },
      {
        $project: {
          _id: 1,
          serviceId: 1, // Include serviceId in the response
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
          avgRating: 1, // Include average rating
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

    const doctorServices = await Service.aggregate([
      { $match: { doctorId: new mongoose.Types.ObjectId(doctorId) } },
      {
        $lookup: {
          from: "clinics",
          localField: "clinicId",
          foreignField: "_id",
          as: "clinicInfo",
        },
      },
      {
        $lookup: {
          from: "doctors",
          localField: "doctorId",
          foreignField: "_id",
          as: "doctorInfo",
        },
      },
      { $unwind: "$doctorInfo" },
      {
        $lookup: {
          from: "ratings", // Assuming ratings are stored in 'ratings' collection
          localField: "doctorId",
          foreignField: "doctorId",
          as: "doctorRatings",
        },
      },
      {
        $addFields: {
          averageRating: {
            $round: [
              {
                $ifNull: [{ $avg: "$doctorRatings.rating" }, 5], // Return 5 if no ratings exist
              },
              1, // Round the average rating to 1 decimal place
            ],
          },
        },
      },
      {
        $group: {
          _id: "$doctorId",
          services: {
            $push: {
              serviceId: "$_id",
              treatmentName: "$treatmentName",
              specialty: "$specialty",
              fees: "$fees",
              description: "$description",
              duration: "$duration",
            },
          },
          clinicInfo: { $addToSet: "$clinicInfo" },
          doctorInfo: { $first: "$doctorInfo" },
          averageRating: { $first: "$averageRating" }, // Include the rounded average rating in the result
        },
      },
      {
        $project: {
          _id: 1,
          services: 1,
          clinicInfo: {
            _id: 1,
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
          averageRating: 1, // Include the average rating field in the response
        },
      },
    ]);

    if (doctorServices.length === 0) {
      const clinics = await Clinic.aggregate([
        { $match: { doctorId: new mongoose.Types.ObjectId(doctorId) } },
        {
          $lookup: {
            from: "services",
            localField: "_id",
            foreignField: "clinicId",
            as: "associatedServices",
          },
        },
        {
          $project: {
            _id: 1,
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
            associatedServices: { $size: "$associatedServices" },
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
      data: doctorServices[0],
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

// find doctor api
export const getUniqueCitiesApi = asyncHandler(async (req, res) => {
  try {
    // Aggregate query to get unique cities from the Clinic collection
    const uniqueCities = await Clinic.aggregate([
      {
        $group: {
          _id: null,
          cities: { $addToSet: "$city" }, // Get distinct cities
        },
      },
      {
        $project: {
          _id: 0,
          cities: { $sortArray: { input: "$cities", sortBy: 1 } }, // Sort cities in ascending order
        },
      },
    ]);

    // Check if cities are found
    if (uniqueCities.length === 0 || uniqueCities[0].cities.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No unique cities found in the clinic collection.",
        data: [],
      });
    }

    // Fetch 10 random doctors with services, ensuring no duplicates
    const randomDoctors = await Doctor.aggregate([
      { $sample: { size: 10 } }, // Get 10 random doctors
      {
        $lookup: {
          from: "services", // Lookup services related to the doctor
          localField: "_id", // Match doctor _id with service doctorId
          foreignField: "doctorId", // In the Service collection, doctorId refers to _id
          as: "services", // Store the associated services
        },
      },
      { $match: { "services.0": { $exists: true } } }, // Only doctors that have associated services
      {
        $lookup: {
          from: "clinics", // Lookup clinic data for each doctor via the service's clinicId
          localField: "services.clinicId", // Use the clinicId from services collection
          foreignField: "_id",
          as: "clinic", // Add clinic details to doctor
        },
      },
      { $unwind: "$clinic" }, // Flatten the clinic array to get single clinic data
      {
        $lookup: {
          from: "ratings", // Lookup ratings collection to get average rating
          localField: "_id", // Match doctor _id with rating doctorId
          foreignField: "doctorId", // In the Rating collection, doctorId refers to _id
          as: "ratings", // Store ratings in an array
        },
      },
      {
        $project: {
          _id: 1,
          name: 1, // Keep the original 'name' field
          profileUrl: 1,
          experience: 1,
          specialization: 1,
          highlights: 1,
          hobbies: 1,
          clinic: { name: 1, state: 1, city: 1, country: 1, address: 1 }, // Include complete clinic details
          services: {
            treatmentName: 1,
            specialty: 1, // Include services and specialty
            serviceId: { $arrayElemAt: ["$services._id", 0] }, // Get the first serviceId from the services array
          },
          avgRating: {
            $ifNull: [
              { $avg: "$ratings.rating" }, // Calculate average rating
              5, // Default to 5 if no ratings found
            ],
          },
        },
      },
    ]);

    // Check if no doctors are found
    if (randomDoctors.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Unique cities retrieved successfully. No doctors found with services.",
        data: {
          cities: uniqueCities[0].cities,
          doctors: [],
        },
      });
    }

    // Remove duplicates and ensure unique doctor data
    const uniqueDoctorsSet = new Set();
    const uniqueDoctors = [];

    randomDoctors.forEach((doctor) => {
      const doctorId = doctor._id.toString();

      if (!uniqueDoctorsSet.has(doctorId)) {
        uniqueDoctorsSet.add(doctorId); // Ensure no duplicate doctors

        uniqueDoctors.push({
          doctorId: doctor._id,
          doctorName: doctor.name, // Rename 'name' to 'doctorName' in the response
          highlights: doctor.highlights || [],
          hobbies: doctor.hobbies || [],
          specialization: doctor.specialization || "N/A",
          clinic: {
            name: doctor.clinic.name,
            state: doctor.clinic.state,
            city: doctor.clinic.city,
            country: doctor.clinic.country,
            address: doctor.clinic.address,
          },
          experience: doctor.experience || 0,
          profileUrl: doctor.profileUrl || "",
          treatmentName: doctor.services.length > 0 ? doctor.services[0].treatmentName : "N/A",
          specialty: doctor.services.length > 0 ? doctor.services[0].specialty : "N/A",
          serviceId: doctor.services.length > 0 ? doctor.services[0].serviceId : "N/A", // Return only first serviceId
          avgRating: doctor.avgRating, // Include average rating here
        });
      }
    });

    // Return unique cities and doctor data
    return res.status(200).json({
      success: true,
      message: "Unique cities and random doctors retrieved successfully.",
      data: {
        cities: uniqueCities[0].cities,
        doctors: uniqueDoctors, // The doctorName is included here
      },
    });
  } catch (error) {
    console.error("Error fetching unique cities and random doctors:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching data.",
      error: error.message,
    });
  }
});

export const getTreatmentNamesByCityApi = asyncHandler(async (req, res) => {
  const { city } = req.params;

  try {
    // Fetch treatments and their associated services (doctor and clinic information)
    const treatments = await Service.aggregate([
      {
        $lookup: {
          from: "clinics", // Join with clinics collection
          localField: "clinicId",
          foreignField: "_id",
          as: "clinicInfo",
        },
      },
      {
        $lookup: {
          from: "doctors", // Join with doctors collection
          localField: "doctorId",
          foreignField: "_id",
          as: "doctorInfo",
        },
      },
      { $match: { "clinicInfo.city": city } }, // Filter by city
      { $group: { _id: "$treatmentName", services: { $push: "$$ROOT" } } }, // Group by treatmentName and keep associated services
      { $sort: { _id: 1 } }, // Sort treatment names in ascending order
    ]);

    // If no treatments are found, return an empty response
    if (treatments.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No treatments found for the provided city.",
        data: {
          treatments: [],
          doctors: [],
        },
      });
    }

    // Get unique treatment names
    const treatmentNames = treatments.map((treatment) => treatment._id);

    // Set to track unique doctor IDs and avoid duplicate doctors
    const uniqueDoctorsSet = new Set();
    const doctors = [];

    // Get the list of doctors associated with each treatment, ensuring no duplicates
    for (const treatment of treatments) {
      for (const service of treatment.services) {
        for (const doctor of service.doctorInfo) {
          if (!uniqueDoctorsSet.has(doctor._id.toString())) {
            uniqueDoctorsSet.add(doctor._id.toString()); // Add doctor ID to the set

            // Lookup ratings and calculate average rating
            const ratings = await Rating.aggregate([
              { $match: { doctorId: doctor._id } }, // Match ratings for the doctor
              { $group: { _id: "$doctorId", avgRating: { $avg: "$rating" } } }, // Calculate average rating
            ]);

            const avgRating = ratings.length > 0 ? ratings[0].avgRating : 5; // Default to 5 if no ratings

            doctors.push({
              doctorId: doctor._id, // Doctor's ID
              doctorName: doctor.name, // Doctor's name
              highlights: doctor.highlights, // Doctor's highlights
              hobbies: doctor.hobbies, // Doctor's hobbies
              specialization: doctor.specialization, // Doctor's specialization
              clinic: {
                name: service.clinicInfo[0]?.name || "Unknown Clinic", // Clinic name
                state: service.clinicInfo[0]?.state || "Unknown State", // Clinic state
                city: service.clinicInfo[0]?.city || "Unknown City", // Clinic city
                country: service.clinicInfo[0]?.country || "Unknown Country", // Clinic country
                address: service.clinicInfo[0]?.address || "Unknown Address", // Clinic address
              },
              experience: doctor.experience, // Doctor's experience
              profileUrl: doctor.profileUrl, // Doctor's profile URL
              treatmentName: service.treatmentName, // Treatment name from Service
              specialty: service.specialty, // Specialty from Service
              serviceId: service._id, // Service ID from Service collection
              avgRating: avgRating, // Include the avgRating
            });
          }
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: "Treatment names and doctor details retrieved successfully.",
      data: {
        treatments: treatmentNames, // List of treatment names
        doctors: doctors, // List of unique doctors with details
      },
    });
  } catch (error) {
    console.error("Error fetching treatments and doctor details:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching doctor details.",
      error: error.message,
    });
  }
});

export const getSpecialtiesByTreatmentApi = asyncHandler(async (req, res) => {
  const { city, treatmentName } = req.params;

  try {
    // Aggregate services with clinic and doctor details
    const specialties = await Service.aggregate([
      {
        $lookup: {
          from: "clinics",
          localField: "clinicId",
          foreignField: "_id",
          as: "clinicInfo",
        },
      },
      {
        $lookup: {
          from: "doctors",
          localField: "doctorId",
          foreignField: "_id",
          as: "doctorInfo",
        },
      },
      { $match: { "clinicInfo.city": city, treatmentName } }, // Filter by city and treatment name
      { $group: { _id: "$specialty", services: { $push: "$$ROOT" } } }, // Group by specialty and keep all services
      { $sort: { _id: 1 } }, // Sort specialties in ascending order
    ]);

    // If no specialties are found, return an empty response
    if (specialties.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No specialties found for the provided treatment in the city.",
        data: {
          specialties: [],
          doctors: [],
        },
      });
    }

    // Set to track unique doctor IDs and avoid duplicate doctors
    const uniqueDoctorsSet = new Set();
    const doctors = [];

    // Get the list of doctors associated with each specialty, ensuring no duplicates
    for (const specialty of specialties) {
      for (const service of specialty.services) {
        for (const doctor of service.doctorInfo) {
          if (!uniqueDoctorsSet.has(doctor._id.toString())) {
            uniqueDoctorsSet.add(doctor._id.toString()); // Add doctor ID to the set

            // Lookup ratings and calculate average rating
            const ratings = await Rating.aggregate([
              { $match: { doctorId: doctor._id } }, // Match ratings for the doctor
              { $group: { _id: "$doctorId", avgRating: { $avg: "$rating" } } }, // Calculate average rating
            ]);

            const avgRating = ratings.length > 0 ? ratings[0].avgRating : 5; // Default to 5 if no ratings

            doctors.push({
              doctorId: doctor._id, // Doctor's ID
              doctorName: doctor.name, // Doctor's name
              highlights: doctor.highlights, // Doctor's highlights
              hobbies: doctor.hobbies, // Doctor's hobbies
              specialization: doctor.specialization, // Doctor's specialization
              clinic: {
                name: service.clinicInfo[0]?.name || "Unknown Clinic", // Clinic name
                state: service.clinicInfo[0]?.state || "Unknown State", // Clinic state
                city: service.clinicInfo[0]?.city || "Unknown City", // Clinic city
                country: service.clinicInfo[0]?.country || "Unknown Country", // Clinic country
                address: service.clinicInfo[0]?.address || "Unknown Address", // Clinic address
              },
              experience: doctor.experience, // Doctor's experience
              profileUrl: doctor.profileUrl, // Doctor's profile URL
              treatmentName: service.treatmentName, // Treatment name from Service
              specialty: service.specialty, // Specialty from Service
              serviceId: service._id, // Service ID from Service collection
              avgRating: avgRating, // Include the avgRating
            });
          }
        }
      }
    }

    // Extract specialties in sorted order
    const specialtyNames = specialties.map((specialty) => specialty._id);

    return res.status(200).json({
      success: true,
      message: "Specialties and doctor details retrieved successfully.",
      data: {
        specialties: specialtyNames, // List of specialties
        doctors: doctors, // List of unique doctors with details
      },
    });
  } catch (error) {
    console.error("Error fetching specialties and doctor details:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching specialties and doctor details.",
      error: error.message,
    });
  }
});

export const getDoctorsByCityTreatmentAndSpecialtyApi = asyncHandler(async (req, res) => {
  const { city, treatmentName, specialty } = req.params;

  try {
    // Aggregate services with clinic and doctor details based on the city, treatmentName, and specialty
    const doctorsList = await Service.aggregate([
      {
        $lookup: {
          from: "clinics",
          localField: "clinicId",
          foreignField: "_id",
          as: "clinicInfo",
        },
      },
      {
        $lookup: {
          from: "doctors",
          localField: "doctorId",
          foreignField: "_id",
          as: "doctorInfo",
        },
      },
      {
        $match: {
          "clinicInfo.city": city, // Filter by city
          treatmentName, // Filter by treatment name
          specialty, // Filter by specialty
        },
      },
      {
        $group: {
          _id: "$doctorId", // Group by doctorId to avoid duplicates
          doctorDetails: { $first: "$doctorInfo" }, // Get the first doctor info in the group
          clinicDetails: { $first: "$clinicInfo" }, // Get the first clinic info in the group
          treatmentName: { $first: "$treatmentName" }, // Include treatment name
          specialty: { $first: "$specialty" }, // Include specialty
          serviceId: { $first: "$_id" }, // Include the service ID
        },
      },
      { $sort: { _id: 1 } }, // Sort by doctor ID in ascending order
    ]);

    // If no doctors are found, return an empty response
    if (doctorsList.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No doctors found for the provided city, treatment, and specialty.",
        data: [],
      });
    }

    // Set to track unique doctor IDs and avoid duplicate doctors
    const uniqueDoctorsSet = new Set();
    const doctors = [];

    // Get the list of doctors associated with each specialty, ensuring no duplicates
    for (const doctor of doctorsList) {
      if (!uniqueDoctorsSet.has(doctor._id.toString())) {
        uniqueDoctorsSet.add(doctor._id.toString());

        // Lookup ratings and calculate average rating
        const ratings = await Rating.aggregate([
          { $match: { doctorId: doctor._id } }, // Match ratings for the doctor
          { $group: { _id: "$doctorId", avgRating: { $avg: "$rating" } } }, // Calculate average rating
        ]);

        const avgRating = ratings.length > 0 ? ratings[0].avgRating : 5; // Default to 5 if no ratings

        doctors.push({
          doctorId: doctor._id, // Doctor's ID
          doctorName: doctor.doctorDetails[0]?.name || "Unknown Doctor", // Doctor's name
          highlights: doctor.doctorDetails[0]?.highlights || "No highlights", // Doctor's highlights
          hobbies: doctor.doctorDetails[0]?.hobbies || "No hobbies listed", // Doctor's hobbies
          specialization: doctor.doctorDetails[0]?.specialization || "No specialization", // Doctor's specialization
          clinic: {
            name: doctor.clinicDetails[0]?.name || "Unknown Clinic", // Clinic name
            state: doctor.clinicDetails[0]?.state || "Unknown State", // Clinic state
            city: doctor.clinicDetails[0]?.city || "Unknown City", // Clinic city
            country: doctor.clinicDetails[0]?.country || "Unknown Country", // Clinic country
            address: doctor.clinicDetails[0]?.address || "Unknown Address", // Clinic address
          },
          experience: doctor.doctorDetails[0]?.experience || "No experience listed", // Doctor's experience
          profileUrl: doctor.doctorDetails[0]?.profileUrl || "No profile URL", // Doctor's profile URL
          treatmentName: doctor.treatmentName, // Treatment name
          specialty: doctor.specialty, // Specialty
          serviceId: doctor.serviceId, // Service ID from the Service collection
          avgRating: avgRating, // Include the avgRating
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: "Doctors retrieved successfully.",
      data: doctors,
    });
  } catch (error) {
    console.error("Error fetching doctors:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching doctors.",
      error: error.message,
    });
  }
});

export const getClinicDetailsByIdApi = asyncHandler(async (req, res) => {
  const { id } = req.params;

  try {
    // Fetch clinic by ID
    const clinic = await Clinic.findById(id);

    if (!clinic) {
      return res.status(404).json({ message: "Clinic not found" });
    }

    // Fetch associated doctor by doctorId in clinic
    const doctor = await Doctor.findById(clinic.doctorId);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    // Fetch all services associated with the clinic
    const services = await Service.find({ clinicId: clinic._id });

    // Fetch appointments for the clinic
    const totalAppointments = await Appointment.countDocuments({ clinicId: clinic._id });
    const todayAppointments = await Appointment.find({
      clinicId: clinic._id,
      appointmentDate: new Date().toISOString().split("T")[0], // Current date in YYYY-MM-DD format
    });
    const upcomingAppointments = await Appointment.find({
      clinicId: clinic._id,
      appointmentDate: { $gt: new Date().toISOString().split("T")[0] }, // Appointments scheduled after today
    });

    // Prepare response data
    const responseData = {
      status: true,
      message: "Clinic details retrieved successfully",
      clinic: {
        name: clinic.name,
        address: clinic.address,
        contactNumber: clinic.contactNumber,
        lat: clinic.lat,
        long: clinic.long,
        clinicPhotos: clinic.clinicPhotos,
        workPhotos: clinic.workPhotos,
        day: clinic.day,
        city: clinic.city,
        state: clinic.state,
        pincode: clinic.fullAddress?.postcode, // Assuming postcode is in fullAddress
      },
      doctor: {
        _id: doctor._id,
        name: doctor.name,
        highlights: doctor.highlights,
        profileUrl: doctor.profileUrl,
        experience: doctor.experience,
        specialization: doctor.specialization,
        degree: doctor.degree,
      },
      services: services.map((service) => ({
        serviceId: service._id,
        treatmentName: service.treatmentName,
        description: service.description,
        fees: service.fees,
        duration: service.duration,
        specialty: service.specialty,
      })),
      stats: {
        totalAppointments: totalAppointments,
        totalServices: services.length,
        todayAppointments: todayAppointments.length,
        upcomingAppointments: upcomingAppointments.length,
      },
    };

    // Send response
    res.json(responseData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

export const getTotalPlatformStatsApi = asyncHandler(async (req, res) => {
  try {
    // Fetch totals for each entity
    const totalClinics = await Clinic.countDocuments();
    const totalDoctors = await Doctor.countDocuments();
    const totalPatients = await Patient.countDocuments();
    const totalAppointments = await Appointment.countDocuments();
    const totalTransactions = await Transaction.countDocuments();
    const totalUsers = await User.countDocuments();
    const totalServices = await Service.countDocuments();

    // Return the totals as a JSON response
    return res.status(200).json({
      totalClinics,
      totalDoctors,
      totalPatients,
      totalAppointments,
      totalTransactions,
      totalUsers,
      totalServices,
      status: true,
      message: "all stats fetched",
    });
  } catch (error) {
    console.error("Error calculating totals:", error);
    return res.status(500).json({ message: "An error occurred while calculating totals" });
  }
});

export const getRecentRatingsApi = asyncHandler(async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 9, 1), 30);

    const ratings = await Rating.find({ comment: { $exists: true, $ne: "" } })
      .sort({ updatedAt: -1 })
      .limit(limit)
      .populate({
        path: "userId",
        select: "name profileUrl",
      })
      .populate({
        path: "doctorId",
        select: "name specialization",
      });

    const formattedRatings = ratings.map((item) => ({
      _id: item._id,
      rating: item.rating,
      comment: item.comment,
      date: item.date,
      userName: item.userId?.name || "Verified Patient",
      profileUrl: item.userId?.profileUrl || "",
      doctorName: item.doctorId?.name || "",
      specialization: item.doctorId?.specialization || "",
    }));

    return res.status(200).json({
      status: true,
      message: "Recent ratings fetched successfully",
      data: formattedRatings,
    });
  } catch (error) {
    console.error("Error fetching recent ratings:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
});

// rating

// All rating with hashMore [search]
export const getDoctorRatingsAllApi = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { limit = 10 } = req.query;

  if (!doctorId) {
    return res.status(400).json({
      status: false,
      message: "doctorId is required",
    });
  }

  try {
    const ratings = await Rating.find({ doctorId })
      .limit(Number(limit)) // Limit results based on the provided limit
      .populate({
        path: "userId",
        select: "name profileUrl",
      });

    const formattedRatings = ratings.map((rating) => ({
      userName: rating.userId?.name || "Unknown User",
      profileUrl: rating.userId?.profileUrl || "",
      comment: rating.comment,
      rating: rating.rating,
      date: rating.date,
    }));

    const totalRatings = await Rating.countDocuments({ doctorId });
    const hasMore = totalRatings > ratings.length;

    return res.status(200).json({
      status: true,
      message: "Ratings fetched successfully",
      data: formattedRatings,
      hasMore,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
});

export const getDoctorRatingsAllSortedApi = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { limit = 10, sortBy = "latest" } = req.query;

  if (!doctorId) {
    return res.status(400).json({
      status: false,
      message: "doctorId is required",
    });
  }

  try {
    const sortOrder = sortBy === "oldest" ? 1 : -1; // Default to latest if not 'oldest'

    const ratings = await Rating.find({ doctorId }).sort({ updatedAt: sortOrder }).populate({
      path: "userId",
      select: "name profileUrl",
    });

    // Limit the number of ratings returned after sorting
    const limitedRatings = ratings.slice(0, Number(limit));

    const formattedRatings = limitedRatings.map((rating) => ({
      userName: rating.userId?.name || "Unknown User",
      profileUrl: rating.userId?.profileUrl || "",
      comment: rating.comment,
      rating: rating.rating,
      date: rating.date,
    }));

    return res.status(200).json({
      status: true,
      message: "Ratings fetched successfully",
      data: formattedRatings,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
});

export const searchDoctorRatingsAllApi = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { search = "" } = req.query;

  if (!doctorId) {
    return res.status(400).json({
      status: false,
      message: "doctorId is required",
    });
  }

  try {
    let ratings;

    if (search) {
      if (search) {
        ratings = await Rating.find({
          doctorId,
          comment: { $regex: search, $options: "i" },
        }).populate({
          path: "userId",
          select: "name email profileUrl",
        });
      }

      if (!ratings || ratings.length === 0) {
        const user = await User.findOne({
          $or: [{ name: { $regex: search, $options: "i" } }, { email: { $regex: search, $options: "i" } }],
        });

        if (user) {
          ratings = await Rating.find({
            doctorId,
            userId: user._id,
          }).populate({
            path: "userId",
            select: "name email profileUrl",
          });
        }
      }
    } else {
      ratings = await Rating.find({ doctorId }).populate({
        path: "userId",
        select: "name email profileUrl",
      });
    }

    const limitedRatings = ratings.slice(0, 10);

    const formattedRatings = limitedRatings.map((rating) => ({
      userName: rating.userId?.name || "Unknown User",
      profileUrl: rating.userId?.profileUrl || "",
      comment: rating.comment,
      rating: rating.rating,
      date: rating.date,
    }));

    return res.status(200).json({
      status: true,
      message: "Ratings fetched successfully",
      data: formattedRatings,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
});

// find nearby clinic
export const findAllClinicInMapApi = asyncHandler(async (req, res) => {
  try {
    const clinics = await Clinic.find()
      .select("lat long name address doctorId _id fullAddress postcode state city clinicPhotos") // Specify the fields you need
      .populate("doctorId", "name")
      .exec();
    return res.status(200).json({
      status: true,
      data: clinics,
      message: "clinic data fetch successfully",
    });
  } catch (err) {
    console.error("Error fetching clinics:", err);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
});

const haversine = (lat1, lon1, lat2, lon2) => {
  const toRad = (value) => (value * Math.PI) / 180; // Convert degrees to radians

  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in kilometers
  return distance;
};

// Fetch nearby clinics and include doctor name

export const findNearbyClinicsApi = asyncHandler(async (req, res) => {
  try {
    const { lat, long } = req.query;

    if (!lat || !long) {
      return res.status(400).json({
        status: false,
        message: "Latitude and longitude are required",
      });
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(long);

    if (isNaN(latitude) || isNaN(longitude)) {
      return res.status(400).json({
        status: false,
        message: "Invalid latitude or longitude",
      });
    }

    const clinics = await Clinic.find().select("lat long name address doctorId _id day clinicPhotos").populate("doctorId", "name");

    const today = moment().tz("Asia/Kolkata").format("dddd"); // Get today's day name
    const currentTime = moment().tz("Asia/Kolkata").format("HH:mm"); // Get current time in 24-hour format

    const nearbyClinics = clinics.filter((clinic) => {
      const distance = haversine(latitude, longitude, clinic.lat, clinic.long);
      return distance <= 10; // 10 km radius
    });

    const formattedClinics = nearbyClinics.map((clinic) => {
      const todaySchedule = clinic.day.find((d) => d.name === today);
      let statusMessage;

      if (todaySchedule) {
        if (todaySchedule.status === "closed") {
          statusMessage = `CLOSED ${today.toUpperCase()}`;
        } else {
          statusMessage = `OPEN ${today.toUpperCase()} ${todaySchedule.openingTime} AM to ${todaySchedule.closingTime} PM`;
        }
      } else {
        statusMessage = `CLOSED ${today.toUpperCase()}`; // Default to closed if no schedule found
      }

      return {
        _id: clinic._id,
        name: clinic.name,
        address: clinic.address,
        lat: clinic.lat,
        long: clinic.long,
        state: clinic.state,
        city: clinic.city,
        clinicPhotos: clinic.clinicPhotos,
        doctorId: clinic.doctorId
          ? {
              _id: clinic.doctorId._id,
              name: clinic.doctorId.name,
            }
          : null,
        todayStatus: statusMessage,
      };
    });

    formattedClinics.sort((a, b) => {
      const distA = haversine(latitude, longitude, a.lat, a.long);
      const distB = haversine(latitude, longitude, b.lat, b.long);
      return distA - distB;
    });

    const topClinics = formattedClinics.slice(0, 10);

    return res.status(200).json({
      status: true,
      data: topClinics,
      message: "Nearby clinics fetched successfully",
    });
  } catch (err) {
    console.error("Error fetching nearby clinics:", err);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
});
