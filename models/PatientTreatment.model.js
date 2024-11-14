import mongoose from "mongoose";

const { Schema } = mongoose;

const MedicationSchema = new Schema({
  name: { type: String, required: true },
  dosage: { type: String, required: true },
  route: { type: String },
  duration: { type: Number },
});

const patientTreatmentSchema = new Schema(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      index: true,
    },
    transactionId: {
      type: Schema.Types.ObjectId,
      ref: "Transaction",
      required: true,
      index: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    clinicId: {
      type: Schema.Types.ObjectId,
      ref: "Clinic",
      required: true,
    },
    medications: [MedicationSchema],
    followUpDate: { type: Date },
    notes: { type: String },
    diseaseName: { type: String, required: true },
    symptoms: { type: String, required: true },
    treatmentOutcome: { type: String },
  },
  { timestamps: true }
);

const PatientTreatment = mongoose.model("PatientTreatment", patientTreatmentSchema);

export default PatientTreatment;
