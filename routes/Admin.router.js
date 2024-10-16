import { Router } from "express";
// import Admin from "../models/Admin.model.js";
import { validationResult } from "express-validator";
import { createAdminAccountApi, verifyAdminAccountOtpApi } from "../controllers/Admin.controller.js";
import { AdminVerifyMiddleware } from "../middlewares/AdminVerify.middleware.js";
import { adminOtpVerificationValidation, adminRegisterValidation } from "../validators/Admin.validator.js";
const router = Router();





router.route("/create-account").post(
  adminRegisterValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  createAdminAccountApi
);



router.route("/otp-verification").patch(
  adminOtpVerificationValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  verifyAdminAccountOtpApi
);




export default router;
