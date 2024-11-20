import { Router } from "express";
import { validationResult } from "express-validator";
import { DoctorVerifyMiddleware } from "../middlewares/DoctorVerifyMiddleware.js";
import {
  activeDoctorPatientListApi,
  addClinicGeneralDetailsApi,
  addClinicWorkingDaysDetailsApi,
  addDoctorServiceApi,
  bookPatientAppointmentTempApi,
  checkBookAppointmentPaymentStatusApi,
  clinicMySearchApi,
  deleteClinicApi,
  deleteClinicPhotoApi,
  deleteMyDoctorServiceApi,
  fetchDoctorAppointmentById,
  getAllDetailedAppointmentsApi,
  getAllTransactionDetailsByDoctorApi,
  getAppointmentStatsApi,
  getDetailedAppointmentsApi,
  getMyClinicByIdApi,
  getMyClinicsApi,
  getMyselfDoctor,
  getMyServicesApi,
  getPatientDetailsApi,
  getServiceByIdApi,
  getTodayAppointmentByAppointmentNumber,
  getTodayAppointmentsByTreatmentName,
  getTodayAppointmentsByUserName,
  getTransactionByIdApi,
  processAppointmentByAppointmentId,
  processRejectAppointmentByAppointmentId,
  rejectedAppointmentByIdApi,
  searchDoctorAllAppointmentsApi,
  searchPatientDetailsByDoctorIdApi,
  searchTodayAppointmentsByTime,
  searchTransactionDetailsApi,
  searchUserInDoctorApi,
  serviceMySearchApi,
  updateDoctorServiceApi,
  uploadClinicPhotosApi,
  uploadDoctorPersonalDetailsApi,
  uploadDoctorQualificationDetailsApi,
  uploadFilesDocumentApi,
  viewAppointmentApiByIdApi,
  viewAppointmentApiByLowIdApi,
  viewPatientDetailsByIdApi,
  viewPatientDetailsByMeDoctorIdApi,
} from "../controllers/Doctor.controller.js";
import {
  clinicPhase1Validator,
  clinicPhase2Validator,
  doctorPersonalUpdateValidator,
  doctorQualificationUpdateValidator,
  processAppointmentValidator,
  serviceValidator,
} from "../validators/Doctor.validator.js";

import { userAppointmentPatientTempValidation } from "../validators/Appointment.validator.js";
import { upload } from "../middlewares/multer.middleware.js";
import { uploadMultiple } from "../middlewares/multerMultiple.middleware.js";
const router = Router();
// update personal general details
router.route("/update-personal-details").patch(
  DoctorVerifyMiddleware,
  doctorPersonalUpdateValidator,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  uploadDoctorPersonalDetailsApi
);

//  update qualification general details
router.route("/update-qualification-details").patch(
  DoctorVerifyMiddleware,
  doctorQualificationUpdateValidator,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  uploadDoctorQualificationDetailsApi
);

// upload documents
router.route("/upload-files-documents").post(
  DoctorVerifyMiddleware,
  upload.fields([
    { name: "profileUrl", maxCount: 1 },
    { name: "signatureUrl", maxCount: 1 },
    { name: "licenseUrl", maxCount: 1 },
    { name: "degreeUrl", maxCount: 1 },
  ]),
  uploadFilesDocumentApi
);

router.route("/get-me-doctor").get(DoctorVerifyMiddleware, getMyselfDoctor);

// after verification

// add clinic Phase 1
router.route("/clinic/add-clinic-general-details").post(
  DoctorVerifyMiddleware,
  clinicPhase1Validator,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  addClinicGeneralDetailsApi
);
//add working hours Phase 2
router.route("/clinic/add-clinic-working-days-details/:clinicId").patch(
  DoctorVerifyMiddleware,
  clinicPhase2Validator,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  addClinicWorkingDaysDetailsApi
);

// upload clinic photo and work photo
router.route("/clinic/upload-clinic-photos/:clinicId").patch(
  DoctorVerifyMiddleware,
  uploadMultiple.fields([
    { name: "clinicPhotos", maxCount: 50 },
    { name: "workPhotos", maxCount: 50 },
  ]),
  uploadClinicPhotosApi
);

// delete clinic photo
router.route("/clinic/delete-clinic-photo/:clinicId").patch(DoctorVerifyMiddleware, deleteClinicPhotoApi);
router.route("/clinic/get-my-clinic").get(DoctorVerifyMiddleware, getMyClinicsApi);
router.route("/clinic/get-my-clinic/:search").get(DoctorVerifyMiddleware, clinicMySearchApi);
router.route("/clinic/get-single-clinic/:id").get(DoctorVerifyMiddleware, getMyClinicByIdApi);
router.route("/clinic/delete-my-clinic/:clinicId").delete(DoctorVerifyMiddleware, deleteClinicApi);

// services
router.route("/service/get-my-service").get(DoctorVerifyMiddleware, getMyServicesApi);
router.route("/service/get-my-service/:search").get(DoctorVerifyMiddleware, serviceMySearchApi);
router.route("/service/get-service/:id").get(DoctorVerifyMiddleware, getServiceByIdApi);
router.route("/service/add-service").post(
  DoctorVerifyMiddleware,
  serviceValidator,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  addDoctorServiceApi
);
router.route("/service/update-service/:id").post(
  DoctorVerifyMiddleware,
  serviceValidator,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array() });
    }
    next();
  },
  updateDoctorServiceApi
);
router.route("/service/delete-service/:id").delete(DoctorVerifyMiddleware, deleteMyDoctorServiceApi);

// appointment
router.route("/appointment/get-today-appointment").get(DoctorVerifyMiddleware, getDetailedAppointmentsApi);
router.route("/appointment/get-today-appointment-stats").get(DoctorVerifyMiddleware, getAppointmentStatsApi);
router.route("/appointment/get-today-appointment-by-appointment-number/:appointmentNumber").get(DoctorVerifyMiddleware, getTodayAppointmentByAppointmentNumber);
router.route("/appointment/get-today-appointment-by-patient-name/:userName").get(DoctorVerifyMiddleware, getTodayAppointmentsByUserName);
router.route("/appointment/get-today-appointment-by-treatment-name/:treatmentName").get(DoctorVerifyMiddleware, getTodayAppointmentsByTreatmentName);
router.route("/appointment/get-today-appointment-by-time/:time").get(DoctorVerifyMiddleware, searchTodayAppointmentsByTime);
router.route("/appointment/get-doctor-appointment-by-id/:appointmentId").get(DoctorVerifyMiddleware, fetchDoctorAppointmentById);
router.route("/appointment/search-get-my-all-appointment").get(DoctorVerifyMiddleware, searchDoctorAllAppointmentsApi);
// process
router.route("/appointment/process-appointment-by-id/:appointmentId").post(
  processAppointmentValidator,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // Get the first error message and send it directly
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }
    next();
  },
  DoctorVerifyMiddleware,
  processAppointmentByAppointmentId
);
// reject
router.route("/appointment/process-reject-appointment-by-id/:appointmentId").patch(DoctorVerifyMiddleware, processRejectAppointmentByAppointmentId);

// All Appointment

router.route("/appointment/get-my-all-appointment").get(DoctorVerifyMiddleware, getAllDetailedAppointmentsApi);

router.route("/appointment/view-appointment-by-id-doctor/:patientTreatmentId").get(DoctorVerifyMiddleware, viewAppointmentApiByIdApi);

// PAtient Api
router.route("/patient/view-patient-by-id-doctor/:userId").get(DoctorVerifyMiddleware, viewPatientDetailsByIdApi);
router.route("/patient/view-appointment-by-id-doctor/:patientTreatmentId").get(DoctorVerifyMiddleware, viewAppointmentApiByLowIdApi);
router.route("/patient/view-rejected-appointment-by-id-doctor/:appointmentId").get(DoctorVerifyMiddleware, rejectedAppointmentByIdApi);

// Transaction
router.route("/transaction/get-my-all-transaction").get(DoctorVerifyMiddleware, getAllTransactionDetailsByDoctorApi);
router.route("/transaction/search-my-all-transaction").get(DoctorVerifyMiddleware, searchTransactionDetailsApi);
router.route("/transaction/get-my-all-transaction/:transactionId").get(DoctorVerifyMiddleware, getTransactionByIdApi);

// Patient
router.route("/patient/search-user").get(DoctorVerifyMiddleware, searchUserInDoctorApi);
router.route("/patient/get-patient-details/:userId").get(DoctorVerifyMiddleware, getPatientDetailsApi);
// Book temp Patient Appointment
router.route("/patient/book-patient-appointment-temp").post(
  userAppointmentPatientTempValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // Return only the first error message
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }
    next();
  },
  DoctorVerifyMiddleware,
  bookPatientAppointmentTempApi
);
// check weather payment received or not
router.route("/patient/book-patient-appointment-payment-status/:transactionId").get(DoctorVerifyMiddleware, checkBookAppointmentPaymentStatusApi);
router.route("/patient/doctor-patient-list-all").get(DoctorVerifyMiddleware, activeDoctorPatientListApi);
router.route("/patient/view-patient-by-id-doctor-my/:userId").get(DoctorVerifyMiddleware, viewPatientDetailsByMeDoctorIdApi);
router.route("/patient/search-patient-list-by-doctor").get(DoctorVerifyMiddleware, searchPatientDetailsByDoctorIdApi);

export default router;
