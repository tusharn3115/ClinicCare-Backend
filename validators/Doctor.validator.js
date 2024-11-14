import { body } from "express-validator";
export const doctorPersonalUpdateValidator = [
  body("name").isLength({ min: 3 }).withMessage("Name must be at least 3 characters long.").trim().escape(),

  body("gender").isIn(["male", "female", "other"]).withMessage("Gender must be either male, female, or other."),

  body("mobile").isLength({ min: 10, max: 10 }).withMessage("Mobile number must be exactly 10 digits long.").isNumeric().withMessage("Mobile number must contain only digits."),

  body("dob").isISO8601().withMessage("Date of birth must be a valid date in YYYY-MM-DD format.").toDate(),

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

export const doctorQualificationUpdateValidator = [
  body("degree").isLength({ min: 1 }).withMessage("Degree is required and must not be empty.").trim().escape(),

  body("licenseNumber").isLength({ min: 1 }).withMessage("licenseNumber is required and must not be empty.").trim().escape(),

  body("specialization").isLength({ min: 1 }).withMessage("specialization is required and must not be empty.").trim().escape(),

  body("experience")
    .isNumeric()
    .withMessage("Experience must be a number.")
    .custom((value) => {
      if (value < 0) {
        throw new Error("Experience must be a non-negative number.");
      }
      return true;
    }),

  body("highlights")
    .optional()
    .isArray()
    .withMessage("Highlights must be an array.")
    .custom((value) => {
      if (!value.length) {
        throw new Error("Highlights array should not be empty.");
      }
      return true;
    }),
];

export const clinicPhase1Validator = [
  body("name").isLength({ min: 1 }).withMessage("Clinic name is required.").trim().escape(),

  body("address").isLength({ min: 1 }).withMessage("Address is required.").trim().escape(),

  body("contactNumber").isLength({ min: 10, max: 10 }).withMessage("contact number must be exactly 10 digits long.").isNumeric().withMessage("Mobile number must contain only digits."),

  body("lat").isFloat().withMessage("Latitude must be a valid number.").not().isEmpty().withMessage("Latitude is required."),

  body("long").isFloat().withMessage("Longitude must be a valid number.").not().isEmpty().withMessage("Longitude is required."),

  body("state").isLength({ min: 1 }).withMessage("State is required.").trim().escape(),

  body("city").isLength({ min: 1 }).withMessage("City is required.").trim().escape(),

  body("country").isLength({ min: 1 }).withMessage("Country is required.").trim().escape(),
  body("fullAddress").notEmpty().withMessage("Full address is required.").isObject().withMessage("Full address must be a valid object."),
];

export const clinicPhase2Validator = [
  body("day")
    .isArray()
    .withMessage("Day information must be an array.")
    .custom((days) => {
      days.forEach((day) => {
        if (!day.name || typeof day.name !== "string") {
          throw new Error("Each day must have a valid name.");
        }
        if (!["open", "closed"].includes(day.status)) {
          throw new Error('Each day must have a valid status of "open" or "closed".');
        }
        if (day.status === "open") {
          if (!day.openingTime || !day.closingTime) {
            throw new Error('Opening and closing times are required when status is "open".');
          }
        }
      });
      return true;
    }),
];
export const clinicPhase3Validator = [
  body("clinicPhotos")
    .isArray({ min: 1 })
    .withMessage("Clinic photos must be an array and contain at least one photo.")
    .custom((photos) => {
      if (!photos.length) {
        throw new Error("Clinic photos array cannot be empty.");
      }
      return true;
    }),

  body("workPhotos")
    .isArray({ min: 1 })
    .withMessage("Work photos must be an array and contain at least one photo.")
    .custom((photos) => {
      if (!photos.length) {
        throw new Error("Work photos array cannot be empty.");
      }
      return true;
    }),
];

export const serviceValidator = [
  body("treatmentName").trim().notEmpty().withMessage("Treatment name is required.").isString().withMessage("Treatment name must be a string."),

  body("specialty").trim().notEmpty().withMessage("Specialty is required.").isString().withMessage("Specialty must be a string."),

  body("fees")
    .notEmpty()
    .withMessage("Fees are required.")
    .isNumeric()
    .withMessage("Fees must be a number.")
    .custom((value) => {
      if (value <= 0) {
        throw new Error("Fees must be a positive number.");
      }
      return true;
    }),

  body("duration")
    .notEmpty()
    .withMessage("Duration is required.")
    .isNumeric()
    .withMessage("Duration must be a number.")
    .custom((value) => {
      if (value < 1) {
        throw new Error("Duration must be at least 1 minute.");
      }
      return true;
    }),

  body("limit")
    .notEmpty()
    .withMessage("Slot availability limit is required.")
    .isNumeric()
    .withMessage("Slot availability limit must be a number.")
    .custom((value) => {
      if (value < 1) {
        throw new Error("Slot availability limit must be at least 1 .");
      }
      return true;
    }),

  body("clinicId").trim().notEmpty().withMessage("Clinic ID is required.").isString().withMessage("Clinic ID must be a string."),

  body("description").trim().notEmpty().withMessage("Description is required.").isString().withMessage("Description must be a string."),
];

export const processAppointmentValidator = [
  body("appointmentId").isMongoId().withMessage("Invalid appointment ID format.").notEmpty().withMessage("Appointment ID is required."),

  body("followUpDate")
    .optional()
    .custom((value) => {

      const datePattern = /^\d{4}-\d{2}-\d{2}$/;
      if (value && !datePattern.test(value)) {
        throw new Error("Follow-up date must be in YYYY-MM-DD format (e.g. 2024-11-14)");
      }
      return true;
    })
    .withMessage("Follow-up date must be in a valid date format."),

  body("notes").optional().isString().withMessage("Notes must be a string.").trim(),

  body("diseaseName").isLength({ min: 1 }).withMessage("Disease name is required.").trim().escape(),

  body("symptoms").isLength({ min: 1 }).withMessage("Symptoms are required.").trim().escape(),

  body("treatmentOutcome").optional().isString().withMessage("Treatment outcome must be a string.").trim(),

  body("medications")
    .isArray({ min: 1 })
    .withMessage("Medications must be an array and contain at least one medication.")
    .notEmpty()
    .withMessage("Medications list cannot be empty.")
    .custom((value) => {
      value.forEach((med, index) => {
        if (!med.name || !med.dose) {
          throw new Error(`Medication at index ${index} must have a name and dose.`);
        }
        if (med.route && typeof med.route !== "string") {
          throw new Error(`Route, if provided, for medication at index ${index} must be a string.`);
        }

        const duration = parseFloat(med.duration);
        if (isNaN(duration)) {
          throw new Error(`Duration, if provided, for medication at index ${index} must be a number.`);
        }
      });
      return true;
    }),

  body("testPrescribed")
    .optional()
    .isArray()
    .withMessage("Test prescribed must be an array.")
    .custom((value) => {
      if (value && value.length > 0) {
        value.forEach((test, index) => {
          if (typeof test !== "string") {
            throw new Error(`Test at index ${index} must be a string.`);
          }
        });
      }
      return true;
    }),
];
