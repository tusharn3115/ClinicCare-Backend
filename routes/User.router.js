import { Router } from "express";
import { validationResult } from "express-validator";
import { changePasswordValidation, ratingValidation, userRegisterValidation, userUpdateValidation } from "../validators/User.validator.js";
import { upload } from "../middlewares/multer.middleware.js";
import {
  changeUserActivePasswordApi,
  getActiveUserDetailApi,
  getPlatformFeeApi,
  getServiceByIdApi,
  getAllAppointmentsActiveUserApi,
  getServicesByDoctorIdApi,
  viewAppointmentUserApiByIdApi,
  getTodayAppointmentsActiveUserApi,
  updateMeUserByIdApi,
  downloadReportPdfDataApi,
  downloadAppointmentPdfDataApi,
  uploadUserProfileImageApi,
  rejectedAppointmentUserByIdApi,
  userRegisterApi,
  verifyUserEmailApi,
  searchMyAllAppointmentUserApi,
  giveRatingUserApi,
  getMyRatingApi,
} from "../controllers/User.controller.js";
import { UserVerifyMiddleware } from "../middlewares/UserVerify.middleware.js";

const router = Router();

// create user
router.route("/create-account").post(
  upload.single("profileImage"),
  userRegisterValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Profile image is required. Please upload a profile image.",
      });
    }

    next();
  },
  userRegisterApi
);

router.get("/verify-user-email", verifyUserEmailApi);
router.get("/service/get-service-by-id/:id", UserVerifyMiddleware, getServiceByIdApi);
router.get("/service/get-platform-fee", UserVerifyMiddleware, getPlatformFeeApi);
router.get("/service/get-service/:doctorId", getServicesByDoctorIdApi);

// user
router.get("/get-me", UserVerifyMiddleware, getActiveUserDetailApi);
router.patch(
  "/update-my-general-details",
  userUpdateValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }

    next();
  },
  UserVerifyMiddleware,
  updateMeUserByIdApi
);
// update profile
router.route("/update-my-profile").patch(
  upload.single("profileImage"),
  (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Profile image is required. Please upload a profile image.",
      });
    }

    next();
  },
  UserVerifyMiddleware,
  uploadUserProfileImageApi
);
// change password using old password
router.route("/update-my-password").patch(
  changePasswordValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }

    next();
  },
  UserVerifyMiddleware,
  changeUserActivePasswordApi
);

// Appointment Apis
// user
router.get("/get-my-today-appointment", UserVerifyMiddleware, getTodayAppointmentsActiveUserApi);
router.get("/get-my-appointment-pdf/:appointmentId", UserVerifyMiddleware, downloadAppointmentPdfDataApi);
router.get("/get-my-report-pdf/:appointmentId", UserVerifyMiddleware, downloadReportPdfDataApi);
router.get("/get-my-all-appointment", UserVerifyMiddleware, getAllAppointmentsActiveUserApi);
router.get("/get-my-rejected-appointment/:appointmentId", UserVerifyMiddleware, rejectedAppointmentUserByIdApi);
router.get("/get-my-completed-appointment/:patientTreatmentId", UserVerifyMiddleware, viewAppointmentUserApiByIdApi);
router.get("/search-my-all-appointment", UserVerifyMiddleware, searchMyAllAppointmentUserApi);

// rating
router.post(
  "/give-doctor-rating/:doctorId",
  ratingValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }

    next();
  },
  UserVerifyMiddleware,
  giveRatingUserApi
);
router.get("/get-my-rating/:doctorId", UserVerifyMiddleware, getMyRatingApi);

export default router;
