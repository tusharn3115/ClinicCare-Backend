import { Router } from "express";
import { validationResult } from "express-validator";
import { AdminVerifyMiddleware } from "../middlewares/AdminVerify.middleware.js";
const router = Router();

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

export default router;
