import { Router } from "express";

import { validationResult } from "express-validator";
import { forgetPasswordRequestOtp, OtpVerificationValidation } from "../validators/Common.validator.js";
import { requestPasswordResetOtpApi, resetPasswordApi } from "../controllers/Common.controller.js";
const router = Router();



router.route("/forgot-password").patch(
    forgetPasswordRequestOtp,
    (req, res, next) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: errors.array() });
      }
      next();
    },
    requestPasswordResetOtpApi
  );
  
router.route("/forgot-password/verify-otp").patch(
    OtpVerificationValidation,
    (req, res, next) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: errors.array() });
      }
      next();
    },
    resetPasswordApi
  );
  
export default router;
