import { body } from "express-validator";

export const adminRegisterValidation = [
  body("name").isLength({ min: 3 }).withMessage("Name must be at least 3 characters long.").trim().escape(),

  body("email")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .matches(/@gmail\.com$/)
    .withMessage("Only Gmail accounts are allowed.")
    .normalizeEmail(),
  body("mobile").isLength({ min: 10, max: 10 }).withMessage("Mobile number must be exactly 10 digits long.").isNumeric().withMessage("Mobile number must contain only digits."),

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

  body("permission")
    .isString()
    .withMessage("Permission must be a string.")
    .isIn(["all", "read", "update", "create", "delete"])
    .withMessage("Invalid permission. Allowed values are: all, read, update, create, delete."),
];
export const updateAdminValidation = [
  body("name").isLength({ min: 3 }).withMessage("Name must be at least 3 characters long.").trim().escape(),

  body("email")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .matches(/@gmail\.com$/)
    .withMessage("Only Gmail accounts are allowed.")
    .normalizeEmail(),
  body("mobile").isLength({ min: 10, max: 10 }).withMessage("Mobile number must be exactly 10 digits long.").isNumeric().withMessage("Mobile number must contain only digits."),

  body("permission")
    .isString()
    .withMessage("Permission must be a string.")
    .isIn(["all", "read", "update", "create", "delete"])
    .withMessage("Invalid permission. Allowed values are: all, read, update, create, delete."),
];

export const adminOtpVerificationValidation = [
  body("email")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .matches(/@gmail\.com$/)
    .withMessage("Only Gmail accounts are allowed.")
    .normalizeEmail(),

  body("otp").isLength({ min: 6, max: 6 }).withMessage("OTP must be exactly 6 digits long.").isNumeric().withMessage("OTP must contain only digits."),
];

export const adminOtpResendOtpValidation = [
  body("email")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .matches(/@gmail\.com$/)
    .withMessage("Only Gmail accounts are allowed.")
    .normalizeEmail(),
];

export const adminCreateDoctorValidation = [
  body("name").isLength({ min: 3 }).withMessage("Name must be at least 3 characters long.").trim().escape(),

  body("email")
    .isEmail()
    .withMessage("Must be a valid email address.")
    .matches(/@gmail\.com$/)
    .withMessage("Only Gmail accounts are allowed.")
    .normalizeEmail(),
];

export const validateChangeDoctorStatus = [
  body("newStatus").isIn(["rejected", "completed", "banned"]).withMessage("Invalid status. Valid statuses are 'rejected', 'completed', and 'banned'."),
  body("adminMessage").optional().isString().withMessage("Admin message must be a string."),
];

export const adminChangePasswordForAllValidation = [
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
];
