import { body } from "express-validator";

export const userAppointmentTempValidation = [
  // Validate selectedDate
  body("selectedDate")
    .isDate()
    .withMessage("Selected date must be a valid date in YYYY-MM-DD format.")
    .custom((value) => {
      const selectedDate = new Date(value);
      const currentDate = new Date();
      // Ensure selected date is not in the past
      if (selectedDate < currentDate.setHours(0, 0, 0, 0)) {
        throw new Error("Selected date must be today or in the future.");
      }
      return true;
    }),

  body("selectedTime")
    .isString()
    .withMessage("Selected time must be a valid string.")
    .matches(/^([0-9]{2}):([0-9]{2})\s?(am|AM|Am|pm|PM|Pm)$/)
    .withMessage("Selected time must be in hh:mm am/pm format, with am/pm in any case.")
    .custom((value, { req }) => {
      const { selectedDate } = req.body;
      const selectedDateTime = new Date(`${selectedDate}T${value}`);

      // Ensure selected time is in the future, relative to the current time
      if (selectedDateTime < new Date()) {
        throw new Error("Selected time cannot be in the past.");
      }
      return true;
    }),

  // Validate serviceId
  body("serviceId").isMongoId().withMessage("Service ID must be a valid MongoDB ObjectId.").trim(),
];

export const userAppointmentPatientTempValidation = [
  // Validate selectedDate
  body("appointmentData")
    .isDate()
    .withMessage("Selected date must be a valid date in YYYY-MM-DD format.")
    .custom((value) => {
      const selectedDate = new Date(value);
      const currentDate = new Date();
      if (selectedDate < currentDate.setHours(0, 0, 0, 0)) {
        throw new Error("Selected date must be today or in the future.");
      }
      return true;
    }),

  body("appointmentTime")
    .isString()
    .withMessage("Selected time must be a valid string.")
    .matches(/^([0-9]{2}):([0-9]{2})\s?(am|AM|Am|pm|PM|Pm)$/)
    .withMessage("Selected time must be in hh:mm am/pm format, with am/pm in any case.")
    .custom((value, { req }) => {
      const { selectedDate } = req.body;
      const selectedDateTime = new Date(`${selectedDate}T${value}`);

      if (selectedDateTime < new Date()) {
        throw new Error("Selected time cannot be in the past.");
      }
      return true;
    }),

  body("serviceId").isMongoId().withMessage("Service ID must be a valid MongoDB ObjectId.").trim(),
  body("userId").isMongoId().withMessage("User ID must be a valid MongoDB ObjectId.").trim(),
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
