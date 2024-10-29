import { sendOtpEmailCommon } from "../handlers/Common.handler.js";
import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import User from "../models/User.model.js";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { userVerificationTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";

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
      const emailContent = userVerificationTemplate(user.name, verificationLink,verificationToken);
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
