import Doctor from "../models/Doctor.model.js";
import Clinic from "../models/Clinic.model.js";
import Service from "../models/Services.model.js";
import Appointment from "../models/Appointment.model.js";
import AppointmentTemp from "../models/AppointmentTemp.model.js";
import PlatformFee from "../models/PlatformFee.model.js";
import moment from "moment-timezone";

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

    const { duration, clinicId, limit } = service;

    const clinic = await Clinic.findById(clinicId);
    if (!clinic) {
      return res.status(404).json({ status: false, error: "Clinic not found" });
    }

    const dateObj = moment.tz(`${date}T00:00:00`, "Asia/Kolkata");
    const dayOfWeek = dateObj.format("dddd").toLowerCase();
    const clinicDay = clinic.day.find((day) => day.name.toLowerCase() === dayOfWeek);

    if (!clinicDay || clinicDay.status !== "open") {
      return res.status(400).json({ status: false, error: "Clinic is closed on the selected date" });
    }
    const startTime = moment.tz(`${date} ${clinicDay.openingTime}`, "YYYY-MM-DD HH:mm", "Asia/Kolkata");
    const endTime = moment.tz(`${date} ${clinicDay.closingTime}`, "YYYY-MM-DD HH:mm", "Asia/Kolkata");

    console.log("startTime:", startTime.format("YYYY-MM-DD HH:mm:ss"));
    console.log("endTime:", endTime.format("YYYY-MM-DD HH:mm:ss"));

    let timeSlots = [];
    let currentTime = startTime.clone();

    while (currentTime.isBefore(endTime) || currentTime.isSame(endTime)) {
      const timeSlot = currentTime.format("hh:mm A");
      timeSlots.push(timeSlot);
      currentTime.add(duration, "minutes");
    }

    const bookedAppointments = await Appointment.find({
      clinicId,
      serviceId,
      appointmentDate: date,
    }).select("appointmentTime");

    const appointmentCounts = timeSlots.reduce((counts, slot) => {
      const count = bookedAppointments.filter((appointment) => {
        return appointment.appointmentTime.toLowerCase() === slot.toLowerCase();
      }).length;
      counts[slot] = count;
      return counts;
    }, {});

    const availableTimeSlots = timeSlots.filter((slot) => {
      // Parse the slot time correctly in Asia/Kolkata timezone
      const currentSlotTime = moment.tz(`${date} ${slot}`, "YYYY-MM-DD hh:mm A", "Asia/Kolkata");

      // console.log("Current Slot Time in Asia/Kolkata:",slot, currentSlotTime.format());

      // Check if today in Asia/Kolkata timezone
      const isToday = moment().tz("Asia/Kolkata").format("YYYY-MM-DD") === date;
      // console.log(isToday,currentSlotTime.isBefore(moment().tz("Asia/Kolkata")))
      // Skip past slots if the date is today and the slot time has already passed
      if (isToday && currentSlotTime.isBefore(moment().tz("Asia/Kolkata"))) {
        return false;
      }

      // Check if the slot is available based on the appointment count
      const isAvailable = (appointmentCounts[slot] || 0) < limit;
      return isAvailable;
    });

    return res.status(200).json({
      status: true,
      message: "Available time slots retrieved successfully",
      availableTimeSlots,

      duration,
    });
  } catch (error) {
    console.error("Error fetching available time slots:", error);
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
  let appointmentDateTime = new Date(
    Date.UTC(
      dateParts[0], // Year
      dateParts[1] - 1, // Month (0-based)
      dateParts[2], // Day
      hours, // Hour (in 24-hour format)
      minutes // Minute
    )
  );

  // Convert UTC time to IST (UTC +5:30)
  const IST_OFFSET = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds
  appointmentDateTime = new Date(appointmentDateTime.getTime() + IST_OFFSET);

  return appointmentDateTime;
};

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
