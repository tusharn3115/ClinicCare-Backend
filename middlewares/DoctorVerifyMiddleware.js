import jwt from "jsonwebtoken";
import Doctor from "../models/Doctor.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const DoctorVerifyMiddleware = asyncHandler(async (req, res, next) => {
  try {
    const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({ status: false, message: "Unauthorized request: No token provided" });
    }

    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch doctor based on the decoded token
    const user = await Doctor.findById(decodedToken?.id).select("_id email tokenVersion name isVerified");

    if (!user) {
      return res.status(401).json({ status: false, message: "Unauthorized request: Doctor not found" });
    }

    // Check if the token has the "doctor" role
    if (decodedToken.role !== "doctor") {
      return res.status(401).json({ status: false, message: "Unauthorized request: Doctor access is required to access this request." });
    }

    // Check token version consistency to prevent using outdated tokens
    if (decodedToken.tokenVersion !== user.tokenVersion) {
      return res.status(401).json({
        status: false,
        message: "Unauthorized request: Token is invalid due to a new login session",
      });
    }

    // Add role information to req.user as "doctor"
    req.user = { ...user.toObject(), role: decodedToken.role };
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ status: false, message: "Token has expired" });
    }
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ status: false, message: "Invalid access token" });
    }
    return res.status(401).json({ status: false, message: error.message || "Unauthorized request" });
  }
});
