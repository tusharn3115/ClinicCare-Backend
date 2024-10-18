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

    const user = await Doctor.findById(decodedToken?.id).select("_id email mobile name isVerified");

    if (!user) {
      return res.status(401).json({ status: false, message: "Unauthorized request: Doctor not found" });
    }
    // if (!user.isVerified) {
    //   return res.status(401).json({ status: false, message: "Please verify your doctor account" });
    // }

    if (decodedToken.tokenVersion !== user.tokenVersion) {
      return res.status(401).json({
        status: false,
        message: "Unauthorized request: Token is invalid due to a new login session",
      });
    }

    req.user = user; 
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
