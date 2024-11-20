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
];
