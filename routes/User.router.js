import { Router } from "express";
import { validationResult } from "express-validator";
import { userRegisterValidation } from "../validators/User.validator.js";
import { upload } from "../middlewares/multer.middleware.js";
import { getPlatformFeeApi, getServiceByIdApi, getServicesByDoctorIdApi, userRegisterApi, verifyUserEmailApi } from "../controllers/User.controller.js";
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
router.get("/service/get-service-by-id/:id", UserVerifyMiddleware,getServiceByIdApi);
router.get("/service/get-platform-fee", UserVerifyMiddleware,getPlatformFeeApi);
router.get("/service/get-service/:doctorId",getServicesByDoctorIdApi);

export default router;
