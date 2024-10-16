import { body } from "express-validator";

export const forgetPasswordRequestOtp = [
  body("email")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .matches(/@gmail\.com$/)
    .withMessage("Only Gmail accounts are allowed.")
    .normalizeEmail(),
];
