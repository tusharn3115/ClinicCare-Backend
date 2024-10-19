import { sendOtpEmailCommon } from "../handlers/Common.handler.js";
import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import User from "../models/User.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";



export const requestPasswordResetOtpApi = async (req, res) => {
  const { email } = req.body;

  try {
    // Check for Admin
    let user = await Admin.findOne({ email });
    let userType = 'admin';

    if (!user) {
      // Check for Doctor
      user = await Doctor.findOne({ email });
      userType = 'doctor';

      if (!user) {
        // Check for User
        user = await User.findOne({ email });
        userType = 'user';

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
    let userType = 'admin';

    if (!user) {
      // Check for Doctor
      user = await Doctor.findOne({ email });
      userType = 'doctor';

      if (!user) {
        // Check for User
        user = await User.findOne({ email });
        userType = 'user';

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

    if (!user.verifyOtp(otp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP.",
      });
    }

    const isSamePassword = await user.comparePassword(password); // Ensure you have this method in your models
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from the old password.",
      });
    }

    user.password = await bcrypt.hash(password, 10); // Hash the new password
    user.otp = null;
    user.expiredOtpAt = null;
    await user.save();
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


export const LoginApi = async (req, res) => {
  const { email, password } = req.body;

  try {
    let user;
    let role;

    user = await Admin.findOne({ email });
    role = "admin";

    // If not found, check if the user is a doctor
    if (!user) {
      user = await Doctor.findOne({ email });
      role = "doctor";

      if (user && user.status === false) {
        return res.status(403).json({
          success: false,
          message: "Your account is blocked by admin.",
        });
      }

      // If not found, check if the user is a regular user
      if (!user) {
        user = await User.findOne({ email });
        role = "user";

        if (user && user.status === false) {
          return res.status(403).json({
            success: false,
            message: "Your account is blocked by admin.",
          });
        }

        // If no user is found at all
        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found with this email.",
          });
        }
      }
    }

    // Verify the password using the comparePassword method
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid password.",
      });
    }

    // Admin OTP-based login
    if (role === "admin") {
      user.generateOtp();
      await user.save();
      await sendOtpEmailCommon(user, "login-otp");

      return res.status(200).json({
        success: true,
        role:"admin",
        id: user._id,
        role: role,
        message: "OTP has been sent to your email for account login.",
        email: user.email,
      });
    } else {
      // For doctor and user, update the last active time
      user.lastActiveAt = Date.now();
      await user.save();

      // Generate the JWT token
      const token = jwt.sign(
        {
          id: user._id,
          email: user.email,
          role: role,
          tokenVersion: user.tokenVersion,
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );

      // Set the token as an HttpOnly cookie
      res.cookie("accessToken", token, {
        httpOnly: true,       // Can't be accessed via JavaScript
        secure: process.env.NODE_ENV === "production",  // Ensures cookie is sent only over HTTPS in production
        sameSite: "strict",   // Prevents CSRF attacks
        maxAge: 24 * 60 * 60 * 1000, // Cookie expires in 1 day
      });
      res.cookie('loginState', true, {
        httpOnly: false,    
        secure: process.env.NODE_ENV === 'production', 
        sameSite: 'strict', 
        maxAge: 24 * 60 * 60 * 1000, 
      });
      return res.status(200).json({
        success: true,
        token,
        id: user._id,
        email: user.email,
        role: role,
        message: `${role.charAt(0).toUpperCase() + role.slice(1)} logged in successfully`,
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};


export const verifyOtpForLoginApi = async (req, res) => {
  const { email, otp } = req.body;

  try {
    // Find the admin by email
    const admin = await Admin.findOne({ email });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found with this email.",
      });
    }

    // Verify the OTP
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

    if (!admin.verifyOtp(otp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP.",
      });
    }

    // Manage active device state
    if (admin.activeDevice === 1) {
      admin.activeDevice = 0;
      admin.activeDeviceExpiresAt = now;
    }

    admin.activeDevice = 1;
    admin.lastLogin = now;
    admin.lastActiveAt = now;
    admin.activeDeviceExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // Set expiration time to 24 hours later

    // Increment token version
    admin.tokenVersion += 1;

    // Generate JWT token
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
      { expiresIn: "1d" }
    );

    // Clear OTP fields
    admin.otp = null;
    admin.expiredOtpAt = null;

    await admin.save();

    // Set the token as an HttpOnly cookie
    res.cookie("accessToken", token, {
      httpOnly: true,       // Prevent JavaScript from accessing the cookie
      secure: process.env.NODE_ENV === "production",  // Ensure cookie is only sent over HTTPS in production
      sameSite: "strict",   // Prevents CSRF attacks
      maxAge: 24 * 60 * 60 * 1000, // 1 day expiration
    });

    res.cookie('loginState', true, {
      httpOnly: false,    
      secure: process.env.NODE_ENV === 'production', 
      sameSite: 'strict', 
      maxAge: 24 * 60 * 60 * 1000, 
    });
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      role: "admin",
      token,
      permission: admin.permission,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error.",
      error: error.message,
    });
  }
};
