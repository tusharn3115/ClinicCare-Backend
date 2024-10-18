import { Router } from "express";
import { validationResult } from "express-validator";
import { createAdminAccountApi, createDoctorApi, getAllSubmittedDocumentsApi, resendOtpAdminCreateApi, verifyAdminAccountOtpApi } from "../controllers/Admin.controller.js";
import { AdminVerifyMiddleware } from "../middlewares/AdminVerify.middleware.js";
import { adminCreateDoctorValidation, adminOtpResendOtpValidation, adminOtpVerificationValidation, adminRegisterValidation } from "../validators/Admin.validator.js";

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

router.route("/admin-account-resend-otp").patch(
  adminOtpResendOtpValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  resendOtpAdminCreateApi
);



router.route("/create-doctor").post(
  AdminVerifyMiddleware,adminCreateDoctorValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  createDoctorApi
);


// get all submitted data api

router.route("/doctors/submitted").get(
  AdminVerifyMiddleware,
  getAllSubmittedDocumentsApi
);

export default router;
