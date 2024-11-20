import { Router } from "express";
import { validationResult } from "express-validator";

import { UserVerifyMiddleware } from "../middlewares/UserVerify.middleware.js";
import { createPaymentApi, verifyPaymentApi, verifyPaymentCompletedApi } from "../controllers/Transaction.controller.js";
import { createTransactionValidation } from "../validators/Transaction.validator.js";

const router = Router();

router.post(
  "/create",
  createTransactionValidation,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: errors.array()[0].msg,
      });
    }
    next();
  },
  UserVerifyMiddleware,
  createPaymentApi
);
router.post("/verify-payment/:merchantTransactionId/:appointmentId", verifyPaymentApi);
router.post("/verify-payment-completed/:merchantTransactionId/:appointmentId", verifyPaymentCompletedApi);

export default router;
