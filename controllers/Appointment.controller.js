import { handleOtpGenerationAdmin, handleVerifiedAdmin, sendAdminCreateEmail, sendOtpEmailToDoctor } from "../handlers/Admin.handler.js";
import Admin from "../models/Admin.model.js";
import Doctor from "../models/Doctor.model.js";
import User from "../models/User.model.js";
import Clinic from "../models/Clinic.model.js";
import Service from "../models/Services.model.js";
import Appointment from "../models/Appointment.model.js";

import { asyncHandler } from "../utils/asyncHandler.js";
import mongoose from "mongoose";
import { completedDoctorAccountTemplate, rejectedDoctorAccountTemplate, bannedDoctorAccountTemplate } from "../utils/EmailTemplate/OtpTemplateTheme.js";
import { sendEmail } from "../utils/SendEmail.js";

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
        return (
          !bookedTimes.includes(slot) && currentSlotTime >= new Date()
        );
      });
  
      return res.status(200).json({ status: true, message: "Available time slots retrieved successfully", availableTimeSlots });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ status: false, error: "An error occurred while fetching available time slots" });
    }
  };
  

export const getMeActiveAdminDetailsApi = async (req, res) => {
  try {
    let { userId, clinicId, doctorId, serviceId, treatmentName, fees, duration, specialty, appointmentDate, appointmentTime, appointmentDuration } = req.body;
    // Step 1: Fetch the clinic details
    const clinic = await Clinic.findById(clinicId);
    if (!clinic) {
      return { error: "Clinic not found" };
    }

    // Step 2: Fetch the service details
    const service = await Service.findById(serviceId);
    if (!service) {
      return { error: "Service not found" };
    }

    if (!service.doctorId.equals(doctorId)) {
      return { error: "Doctor does not provide the selected service" };
    }

    const dayOfWeek = new Date(appointmentDate).toLocaleString("en-us", { weekday: "long" }).toLowerCase(); // Get the day (e.g., 'monday')
    const clinicDay = clinic.day.find((day) => day.name.toLowerCase() === dayOfWeek);

    if (!clinicDay || clinicDay.status !== "open") {
      return { error: "Clinic is closed on the selected date" };
    }

    // Step 4: Validate the time slot (check if it’s available for the service)
    const startTime = new Date(`${appointmentDate} ${appointmentTime}`);
    const endTime = new Date(startTime.getTime() + duration * 60000); // Add duration to start time

    // Step 5: Count how many appointments are already booked for this service at this time slot
    const existingAppointments = await Appointment.find({
      clinicId,
      doctorId,
      serviceId, // Ensure that the serviceId is also checked
      appointmentDate,
      appointmentTime: { $gte: startTime, $lt: endTime },
    }).count();

    // Allow up to 3 bookings for the same time slot per service
    if (existingAppointments >= 3) {
      return { error: "The selected time slot is fully booked for this service" };
    }

    // Step 6: Book the appointment
    const newAppointment = new Appointment({
      userId,
      clinicId,
      doctorId,
      serviceId,
      service: { treatmentName, fees, duration, specialty },
      appointmentDate,
      appointmentTime,
      appointmentDuration,
      status: "pending",
    });

    await newAppointment.save();

    return { success: "Appointment booked successfully", appointment: newAppointment };
  } catch (error) {
    console.error(error);
    return { error: "An error occurred while booking the appointment" };
  }
};
