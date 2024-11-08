import { Router } from "express";
import { validationResult } from "express-validator";
import { userRegisterValidation } from "../validators/User.validator.js";
import { upload } from "../middlewares/multer.middleware.js";
import { UserVerifyMiddleware } from "../middlewares/UserVerify.middleware.js";
import { getAvailableTimeSlotApi } from "../controllers/Appointment.controller.js";

const router = Router();

router.get("/available-slots", UserVerifyMiddleware, getAvailableTimeSlotApi);

export default router;
