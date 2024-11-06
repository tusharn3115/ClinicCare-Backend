import { Router } from "express";
import { validationResult } from "express-validator";
import {
  adminChangePasswordApi,
  adminSearchApi,
  changeDoctorStatusApi,
  createAdminAccountApi,
  createAdminAccountPermissionApi,
  createDoctorApi,
  deleteAdminApi,
  getAdminByIdApi,
  getAllAdminsApi,
  getAllDoctorApi,
  getAllSubmittedDocumentsApi,
  getDoctorByIdAdminApi,
  getMeActiveAdminDetailsApi,
  resendOtpAdminCreateApi,
  
  searchAllDoctorsApi,
  
  searchDoctorsSubmittedApi,
  
  updateAdminAccountApi,
  
  verifyAdminAccountOtpApi,
} from "../controllers/Admin.controller.js";
import { AdminVerifyMiddleware } from "../middlewares/AdminVerify.middleware.js";
import {
  adminChangePasswordForAllValidation,
  adminCreateDoctorValidation,
  adminOtpResendOtpValidation,
  adminOtpVerificationValidation,
  adminRegisterValidation,
  updateAdminValidation,
  validateChangeDoctorStatus,
} from "../validators/Admin.validator.js";

const router = Router();



router.route("/get-me-admin").get(AdminVerifyMiddleware, getMeActiveAdminDetailsApi);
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
router.route("/update-admin-account/:id").post(
  updateAdminValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  AdminVerifyMiddleware,
  updateAdminAccountApi
);

router.route("/get-all-admin").get(
  AdminVerifyMiddleware,
  getAllAdminsApi
);
router.route("/get-all-admin/:id").get(
  AdminVerifyMiddleware,
  getAdminByIdApi
);
router.route("/get-all-admin").get(
  AdminVerifyMiddleware,
  getAllAdminsApi
);
router.route("/get-all-admin/:search").get(
  AdminVerifyMiddleware,
  adminSearchApi
);
router.route("/delete-admin/:adminId").delete(
  AdminVerifyMiddleware,
  deleteAdminApi
);




router.route("/create-admin-account-permission").post(
  AdminVerifyMiddleware,adminRegisterValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  createAdminAccountPermissionApi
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
  AdminVerifyMiddleware,
  adminCreateDoctorValidation,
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

router.route("/doctors/submitted").get(AdminVerifyMiddleware, getAllSubmittedDocumentsApi);
router.route("/doctors/search/:search").get(AdminVerifyMiddleware,searchDoctorsSubmittedApi );
router.route("/doctors/get-all-doctor").get(AdminVerifyMiddleware,getAllDoctorApi );
router.route("/doctors/get-all-doctor/:search").get(AdminVerifyMiddleware,searchAllDoctorsApi );

router.route("/doctors/submitted/:id").get(AdminVerifyMiddleware, getDoctorByIdAdminApi);
// update status of application
router.route("/doctors/review-doctor-application/:id").patch(
  AdminVerifyMiddleware,
  validateChangeDoctorStatus,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  changeDoctorStatusApi
);

// change password
router.route("/change-password/:id").patch(
  AdminVerifyMiddleware,
  adminChangePasswordForAllValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  adminChangePasswordApi
);
export default router;
