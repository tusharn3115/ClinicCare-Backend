import { body } from "express-validator";

export const createTransactionValidation = [
  // Validate appointmentId
  body("appointmentId").notEmpty().withMessage("Appointment ID is required.").isMongoId().withMessage("Appointment ID must be a valid MongoDB ObjectId.").trim(),

  // Validate MUID
  body("MUID").notEmpty().withMessage("MUID is required.").isString().withMessage("MUID must be a valid string."),

  // Validate transactionId
  body("transactionId").notEmpty().withMessage("Transaction ID is required.").isString().withMessage("Transaction ID must be a valid string."),
];
