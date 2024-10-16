import { body } from "express-validator";

export const forgetPasswordRequestOtp = [
  body("email")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .matches(/@gmail\.com$/)
    .withMessage("Only Gmail accounts are allowed.")
    .normalizeEmail(),
];

export const OtpVerificationValidation = [
  body("email")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .matches(/@gmail\.com$/)
    .withMessage("Only Gmail accounts are allowed.")
    .normalizeEmail(),

  body("password")
    .isLength({ min: 5 })
    .withMessage("Password must be at least 5 characters long.")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter.")
    .matches(/[a-z]/)
    .withMessage("Password must contain at least one lowercase letter.")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number.")
    .matches(/[\W_]/)
    .withMessage("Password must contain at least one special character.")
    .trim(),
  body("otp").isLength({ min: 6, max: 6 }).withMessage("OTP must be exactly 6 digits long.").isNumeric().withMessage("OTP must contain only digits."),
];

export const loginValidation = [body("email").isEmail().withMessage("Must be a valid email address."), body("password").isLength({ min: 5 })];


export const loginOtpVerifyValidation = [
  body("email")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .matches(/@gmail\.com$/)
    .withMessage("Only Gmail accounts are allowed.")
    .normalizeEmail(),


  body("otp").isLength({ min: 6, max: 6 }).withMessage("OTP must be exactly 6 digits long.").isNumeric().withMessage("OTP must contain only digits."),
];
