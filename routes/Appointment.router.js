import { Router } from "express";
import { validationResult } from "express-validator";

import { UserVerifyMiddleware } from "../middlewares/UserVerify.middleware.js";
import { bookAppointmentTempApi, getAvailableTimeSlotApi } from "../controllers/Appointment.controller.js";
import { userAppointmentTempValidation } from "../validators/Appointment.validator.js";

const router = Router();

router.get("/available-slots", UserVerifyMiddleware, getAvailableTimeSlotApi);

router.post(
  "/book-appointment-temp",
  userAppointmentTempValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // Return only the first error message
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg, // Return the first error message
      });
    }
    next();
  },
  UserVerifyMiddleware,
  bookAppointmentTempApi
);

export default router;
