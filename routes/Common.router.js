import { Router } from "express";
import { validationResult } from "express-validator";
import { forgetPasswordRequestOtp, loginOtpVerifyValidation, loginValidation, OtpVerificationValidation } from "../validators/Common.validator.js";
import {  getDoctorServicesByIdApi, getRandomOurDoctorApi, LoginApi, requestPasswordResetOtpApi, resetPasswordApi, searchOurDoctorApi, verifyOtpForLoginApi } from "../controllers/Common.controller.js";
const router = Router();

router.route("/login").post(
  loginValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  LoginApi
);
router.route("/login/otp-verify").post(
  loginOtpVerifyValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  verifyOtpForLoginApi
);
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

router.route("/our-doctor/:search").get(searchOurDoctorApi);
router.route("/our-doctor").get(getRandomOurDoctorApi);
router.route("/get-doctor-details/:id").get(getDoctorServicesByIdApi);

export default router;
