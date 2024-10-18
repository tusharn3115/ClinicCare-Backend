import { body } from "express-validator";
export const doctorPersonalUpdateValidator = [
    body("name")
      .isLength({ min: 3 })
      .withMessage("Name must be at least 3 characters long.")
      .trim()
      .escape(),
  
    body("gender")
      .isIn(["male", "female", "other"])
      .withMessage("Gender must be either male, female, or other."),
  
    body("mobile")
      .isLength({ min: 10, max: 10 })
      .withMessage("Mobile number must be exactly 10 digits long.")
      .isNumeric()
      .withMessage("Mobile number must contain only digits."),
  
    body("dob")
      .isISO8601()
      .withMessage("Date of birth must be a valid date in YYYY-MM-DD format.")
      .toDate(),
  
    body("hobbies")
      .optional()
      .isArray()
      .withMessage("Hobbies must be an array.")
      .custom((value) => {
        if (!value.length) {
          throw new Error("Hobbies array should not be empty.");
        }
        return true;
      }),
  ];