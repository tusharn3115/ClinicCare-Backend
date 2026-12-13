import { Router } from "express";
import { validationResult } from "express-validator";
import { forgetPasswordRequestOtp, loginOtpVerifyValidation, loginValidation, OtpVerificationValidation } from "../validators/Common.validator.js";
import {
  findAllClinicInMapApi,
  findNearbyClinicsApi,
  getClinicDetailsByIdApi,
  getDoctorRatingsAllApi,
  getDoctorRatingsAllSortedApi,
  getRecentRatingsApi,
  getDoctorsByCityTreatmentAndSpecialtyApi,
  getDoctorServicesByIdApi,
  getRandomOurDoctorApi,
  getSpecialtiesByTreatmentApi,
  getTotalPlatformStatsApi,
  getTreatmentNamesByCityApi,
  getUniqueCitiesApi,
  LoginApi,
  requestPasswordResetOtpApi,
  resetPasswordApi,
  searchDoctorRatingsAllApi,
  searchOurDoctorApi,
  verifyOtpForLoginApi,
} from "../controllers/Common.controller.js";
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
router.route("/get-cities").get(getUniqueCitiesApi);
router.route("/get-treatment-by-city/:city").get(getTreatmentNamesByCityApi);
router.route("/get-specialties-by-treatment/:city/:treatmentName").get(getSpecialtiesByTreatmentApi);
router.route("/get-doctors-by-city-treatment-specialty/:city/:treatmentName/:specialty").get(getDoctorsByCityTreatmentAndSpecialtyApi);

router.route("/get-clinic-by-id/:id").get(getClinicDetailsByIdApi);
router.route("/get-platform-stats").get(getTotalPlatformStatsApi);
router.route("/get-recent-ratings").get(getRecentRatingsApi);

// rating
router.route("/get-rating-doctor-all/:doctorId").get(getDoctorRatingsAllApi);
router.route("/get-rating-doctor-sortBy/:doctorId").get(getDoctorRatingsAllSortedApi);
router.route("/search-rating-doctor/:doctorId").get(searchDoctorRatingsAllApi);

// find near by clinic
router.route("/all-clinic-in-map").get(findAllClinicInMapApi);
router.route("/near-by-clinic").get(findNearbyClinicsApi);

export default router;
