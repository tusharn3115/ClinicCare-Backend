import { Router } from "express";
import { validationResult } from "express-validator";
import { AdminVerifyMiddleware } from "../middlewares/AdminVerify.middleware.js";
import { createOrUpdatePlatformFeeApi, getPlatformFeeApi } from "../controllers/PlatformFee.controller.js";
import { platformFeeValidation } from "../validators/PlatformFee.validator.js";
const router = Router();

router.route("/platformfee").post(
    platformFeeValidation,
    (req, res, next) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: errors.array() });
      }
      next();
    },
    AdminVerifyMiddleware,
    createOrUpdatePlatformFeeApi
  );
router.route("/platformfee").get(

    AdminVerifyMiddleware,
    getPlatformFeeApi
  );

export default router;
