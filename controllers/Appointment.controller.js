import { handleOtpGenerationAdmin, handleVerifiedAdmin, sendAdminCreateEmail, sendOtpEmailToDoctor } from "../handlers/Admin.handler.js";
import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import User from "../models/User.model.js";
import Clinic from "../models/Clinic.model.js";
import Service from "../models/Services.model.js";
import Appointment from "../models/Appointment.model.js";
import AppointmentTemp from "../models/AppointmentTemp.model.js";
import PlatformFee from "../models/PlatformFee.model.js";

// return available time slot
export const getAvailableTimeSlotApi = async (req, res) => {
  const { serviceId, date } = req.query;

  if (!serviceId || !date) {
    return res.status(400).json({ status: false, error: "Missing required fields" });
  }

  try {
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ status: false, error: "Service not found" });
    }

    const { duration, clinicId } = service;

    const clinic = await Clinic.findById(clinicId);
    if (!clinic) {
      return res.status(404).json({ status: false, error: "Clinic not found" });
    }

    const dateObj = new Date(date);
    const dayOfWeek = dateObj.toLocaleString("en-US", { weekday: "long" }).toLowerCase();
    const clinicDay = clinic.day.find((day) => day.name.toLowerCase() === dayOfWeek);

    if (!clinicDay || clinicDay.status !== "open") {
      return res.status(400).json({ status: false, error: "Clinic is closed on the selected date" });
    }

    const startTime = new Date(`${date} ${clinicDay.openingTime}`);
    const endTime = new Date(`${date} ${clinicDay.closingTime}`);

    let timeSlots = [];
    let currentTime = new Date(startTime);
    while (currentTime < endTime) {
      timeSlots.push(currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true }));
      currentTime.setMinutes(currentTime.getMinutes() + parseInt(duration));
    }

    const bookedAppointments = await Appointment.find({
      clinicId,
      serviceId,
      appointmentDate: date,
      appointmentTime: { $gte: startTime, $lt: endTime },
    }).select("appointmentTime");

    const bookedTimes = bookedAppointments.map((app) => new Date(app.appointmentTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true }));

    const availableTimeSlots = timeSlots.filter((slot) => {
      const currentSlotTime = new Date(`${date} ${slot}`);

      // Check if the selected date is today and exclude past times
      const isToday = new Date(date).toDateString() === new Date().toDateString();
      if (isToday && currentSlotTime < new Date()) {
        return false; // Exclude past times for today
      }

      return !bookedTimes.includes(slot);
    });

    // Include the duration in the response
    return res.status(200).json({
      status: true,
      message: "Available time slots retrieved successfully",
      availableTimeSlots,
      duration, // Add duration here
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, error: "An error occurred while fetching available time slots" });
  }
};

// Utility function to convert 12-hour time format to 24-hour IST Date object
const convertToISTDate = (appointmentDate, appointmentTime) => {
  const dateParts = appointmentDate.split("-"); // Split the appointmentDate into [year, month, day]
  const [time, modifier] = appointmentTime.split(" "); // Split the time and AM/PM modifier
  let [hours, minutes] = time.split(":").map(Number); // Extract hours and minutes from the time

  // Adjust the time based on AM/PM
  if (modifier === "PM" && hours !== 12) hours += 12; // Convert PM times to 24-hour format
  if (modifier === "AM" && hours === 12) hours = 0; // Convert 12 AM to 00 hours (midnight)

  // Create a Date object in UTC (will be adjusted later)
  let appointmentDateTime = new Date(Date.UTC(
    dateParts[0], // Year
    dateParts[1] - 1, // Month (0-based)
    dateParts[2], // Day
    hours, // Hour (in 24-hour format)
    minutes // Minute
  ));

  // Convert UTC time to IST (UTC +5:30)
  const IST_OFFSET = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds
  appointmentDateTime = new Date(appointmentDateTime.getTime() + IST_OFFSET);

  return appointmentDateTime;
};

const selectedDate = "2024-11-14";
const selectedTime = "07:00 pm"; // Input in 12-hour format

const appointmentTimeFormat = convertToISTDate(selectedDate, selectedTime);
console.log(appointmentTimeFormat); // This should now show the correct IST time


export const bookAppointmentTempApi = async (req, res) => {
  const { selectedDate, selectedTime, serviceId } = req.body;

  if (!selectedDate || !selectedTime || !serviceId) {
    return res.status(400).json({ status: false, error: "Missing required fields" });
  }

  try {
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ status: false, error: "Service not found" });
    }

    const { clinicId, doctorId, duration, limit } = service;

    const bookingLimit = limit || 3;

    const clinic = await Clinic.findById(clinicId);
    if (!clinic) {
      return res.status(404).json({ status: false, error: "Clinic not found" });
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ status: false, error: "Doctor not found" });
    }

    const platformFeeData = await PlatformFee.findOne().sort({ createdAt: -1 }).limit(1);
    if (!platformFeeData) {
      return res.status(404).json({ status: false, error: "Platform fee not found" });
    }
    const platformFee = platformFeeData.fees;

    const dateObj = new Date(selectedDate);
    const dayOfWeek = dateObj.toLocaleString("en-US", { weekday: "long" }).toLowerCase();
    const clinicDay = clinic.day.find((day) => day.name.toLowerCase() === dayOfWeek);

    if (!clinicDay || clinicDay.status !== "open") {
      return res.status(400).json({ status: false, message: "Clinic is closed on the selected date" });
    }

    const startTime = new Date(`${selectedDate} ${clinicDay.openingTime}`);
    const endTime = new Date(`${selectedDate} ${clinicDay.closingTime}`);
    const appointmentTime = new Date(`${selectedDate} ${selectedTime.toLowerCase()}`);

    if (appointmentTime < startTime || appointmentTime > endTime) {
      return res.status(400).json({ status: false, message: "Selected time is outside clinic's operating hours" });
    }

    const isToday = new Date(selectedDate).toDateString() === new Date().toDateString();
    if (isToday && appointmentTime < new Date()) {
      return res.status(400).json({ status: false, message: "Selected time is in the past" });
    }

    const existingAppointments = await Appointment.find({
      clinicId,
      serviceId,
      appointmentDate: selectedDate,
      appointmentTime: selectedTime.toLowerCase(),
    });

    const appointmentCheck = await Appointment.findOne({
      clinicId,
      serviceId,
      userId: req.user._id,
      appointmentDate: selectedDate,
      appointmentTime: selectedTime.toLowerCase(),
    });
    if (appointmentCheck) {
      return res.status(400).json({ status: false, message: "This service is already booked for this date and time by you" });
    }
    if (existingAppointments.length >= bookingLimit) {
      return res.status(400).json({ status: false, message: `Time slot is fully booked. Limit of ${bookingLimit} reached` });
    }

    const existingAppointment = await AppointmentTemp.findOne({
      userId: req.user._id,
    });

    const appointmentTimeFormat = convertToISTDate(selectedDate, selectedTime); // Get IST time format

    if (existingAppointment) {
      existingAppointment.clinicId = clinicId;
      existingAppointment.doctorId = doctorId;
      existingAppointment.serviceId = serviceId;
      existingAppointment.service = {
        treatmentName: service.treatmentName,
        fees: service.fees,
        duration: service.duration,
        specialty: service.specialty,
        platformFee,
      };
      existingAppointment.appointmentDate = selectedDate;
      existingAppointment.appointmentTime = selectedTime.toLowerCase();
      existingAppointment.appointmentDuration = duration;
      existingAppointment.status = "pending";
      existingAppointment.appointmentTimeFormat = appointmentTimeFormat;

      await existingAppointment.save();

      return res.status(200).json({
        status: true,
        message: "Appointment updated successfully",
        appointmentId: existingAppointment._id,
        platformFee,
      });
    } else {
      const newAppointment = new AppointmentTemp({
        userId: req.user._id,
        clinicId,
        doctorId,
        serviceId,
        service: {
          treatmentName: service.treatmentName,
          fees: service.fees,
          duration: service.duration,
          specialty: service.specialty,
          platformFee,
        },
        appointmentDate: selectedDate,
        appointmentTime: selectedTime.toLowerCase(),
        appointmentDuration: duration,
        status: "pending",
        appointmentTimeFormat, // Save the converted Date object in IST
      });

      await newAppointment.save();

      return res.status(200).json({
        status: true,
        message: "Appointment booked successfully",
        appointmentId: newAppointment._id,
        platformFee,
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, message: "An error occurred while booking the appointment" });
  }
};
