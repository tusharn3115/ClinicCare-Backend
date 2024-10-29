import jwt from "jsonwebtoken";
import User from "../models/User.model.js"; // Import the User model
import { asyncHandler } from "../utils/asyncHandler.js";

export const UserVerifyMiddleware = asyncHandler(async (req, res, next) => {
  try {
    // Get the token from cookies or Authorization header
    const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({ status: false, message: "Unauthorized request: No token provided" });
    }

    // Verify the token
    const decodedToken = jwt.verify(token, process.env.JWT_SECRET);

    // Check the user's role if needed (if you have roles in the User model)
    // For example, you might want to check if the role is not 'admin'
    if (decodedToken.role !== "user") {
      return res.status(401).json({ status: false, message: "Unauthorized request: User access is required to access this request." });
    }

    // Fetch user from the database using the id from the decoded token
    const user = await User.findById(decodedToken?.id).select("_id email mobile name isVerified tokenVersion");

    if (!user) {
      return res.status(401).json({ status: false, message: "Unauthorized request: User not found" });
    }

    if (!user.isVerified) {
      return res.status(401).json({ status: false, message: "Please verify your user account" });
    }

    if (decodedToken.tokenVersion !== user.tokenVersion) {
      return res.status(401).json({
        status: false,
        message: "Unauthorized request: Token is invalid due to a new login session",
      });
    }

    req.user = { ...user.toObject() };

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
