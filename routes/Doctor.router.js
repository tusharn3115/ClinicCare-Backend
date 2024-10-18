import { Router } from "express";
import { validationResult } from "express-validator";
import { DoctorVerifyMiddleware } from "../middlewares/DoctorVerifyMiddleware.js";
import { uploadDoctorPersonalDetailsApi } from "../controllers/Doctor.controller.js";
import { doctorPersonalUpdateValidator } from "../validators/Doctor.validator.js";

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

export default router;
