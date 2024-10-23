import { Router } from "express";
import { validationResult } from "express-validator";
import { DoctorVerifyMiddleware } from "../middlewares/DoctorVerifyMiddleware.js";
import { addClinicGeneralDetailsApi, getMyselfDoctor, uploadDoctorPersonalDetailsApi, uploadDoctorQualificationDetailsApi, uploadFilesDocumentApi } from "../controllers/Doctor.controller.js";
import { clinicPhase1Validator, doctorPersonalUpdateValidator, doctorQualificationUpdateValidator } from "../validators/Doctor.validator.js";
import { upload } from "../middlewares/multer.middleware.js";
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
export default router;
