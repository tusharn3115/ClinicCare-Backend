
import { body } from "express-validator";

export const platformFeeValidation = [body("fees").isFloat({ min: 0 }).withMessage("Fees must be a positive number.").not().isEmpty().withMessage("Fees are required.")];
