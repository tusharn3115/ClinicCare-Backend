import { body } from "express-validator";

export const userRegisterValidation = [
  body("name").isLength({ min: 3 }).withMessage("Name must be at least 3 characters long.").trim().escape(),

  body("dob").isDate().withMessage("Date of birth must be a valid date in YYYY-MM-DD format."),

  body("email").isEmail().withMessage("Must be a valid email address.").normalizeEmail(),

  body("mobile").isLength({ min: 10, max: 10 }).withMessage("Mobile number must be exactly 10 digits long.").isNumeric().withMessage("Mobile number must contain only digits."),

  body("bloodGroup").optional().isIn(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).withMessage("Invalid blood group. Allowed values are: A+, A-, B+, B-, AB+, AB-, O+, O-"),

  body("address").isLength({ min: 5 }).withMessage("Address must be at least 5 characters long.").trim().escape(),

  body("state").isString().withMessage("State must be a string.").trim().escape(),

  body("city").isString().withMessage("City must be a string.").trim().escape(),

  body("country").isString().withMessage("Country must be a string.").trim().escape(),

  body("pincode").isLength({ min: 6, max: 6 }).withMessage("Pincode must be exactly 6 digits long.").isNumeric().withMessage("Pincode must contain only digits."),
  body("gender").isIn(["male", "female", "other"]).withMessage("Gender must be either male, female, or other."),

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


export const userUpdateValidation = [
  body("name").optional().isLength({ min: 3 }).withMessage("Name must be at least 3 characters long.").trim().escape(),

  body("dob").optional().isDate().withMessage("Date of birth must be a valid date in YYYY-MM-DD format."),

  body("email").optional().isEmail().withMessage("Must be a valid email address.").normalizeEmail(),

  body("mobile")
    .optional()
    .isLength({ min: 10, max: 10 }).withMessage("Mobile number must be exactly 10 digits long.")
    .isNumeric().withMessage("Mobile number must contain only digits."),

  body("bloodGroup")
    .optional()
    .isIn(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
    .withMessage("Invalid blood group. Allowed values are: A+, A-, B+, B-, AB+, AB-, O+, O-"),

  body("address").optional().isLength({ min: 5 }).withMessage("Address must be at least 5 characters long.").trim().escape(),

  body("state").optional().isString().withMessage("State must be a string.").trim().escape(),

  body("city").optional().isString().withMessage("City must be a string.").trim().escape(),

  body("country").optional().isString().withMessage("Country must be a string.").trim().escape(),

  body("pincode")
    .optional()
    .isLength({ min: 6, max: 6 }).withMessage("Pincode must be exactly 6 digits long.")
    .isNumeric().withMessage("Pincode must contain only digits."),

  body("gender")
    .optional()
    .isIn(["male", "female", "other"])
    .withMessage("Gender must be either male, female, or other."),
];



export const changePasswordValidation = [
  // Validate old password
  body("oldPassword")
    .exists().withMessage("Old password is required.")
    .isLength({ min: 5 }).withMessage("Old password must be at least 5 characters long."),

  // Validate new password
  body("newPassword")
    .exists().withMessage("New password is required.")
    .isLength({ min: 5 }).withMessage("New password must be at least 5 characters long.")
    .matches(/[A-Z]/).withMessage("New password must contain at least one uppercase letter.")
    .matches(/[a-z]/).withMessage("New password must contain at least one lowercase letter.")
    .matches(/[0-9]/).withMessage("New password must contain at least one number.")
    .matches(/[\W_]/).withMessage("New password must contain at least one special character."),
];




export const ratingValidation = [
  body("rating")
    .exists().withMessage("Rating is required.")
    .isFloat({ min: 1, max: 5 }).withMessage("Rating must be a number between 1 and 5.")
    .custom((value) => {
      if (!/^(\d(\.\d{1})?)$/.test(value)) {
        throw new Error("Rating must be between 1 and 5, with one decimal place if applicable.");
      }
      return true;
    }),

  body("comment")
    .optional()
    .isString().withMessage("Comment must be a valid string.")
    .isLength({ max: 500 }).withMessage("Comment cannot be longer than 500 characters."),
];
