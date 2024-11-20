import mongoose from "mongoose";

const { Schema } = mongoose;

// Define Medication Schema (from previous schema)
const MedicationSchema = new Schema({
  name: { type: String, required: true },
  dose: { type: String, required: true },
  routine: { type: String, required: true },
  duration: { type: Number, required: true },
});

// Combined PatientTreatment Schema
const patientTreatmentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "Doctor", required: true },
    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    clinicId: { type: Schema.Types.ObjectId, ref: "Clinic", required: true },
    service: {
      treatmentName: { type: String, required: true },
      fees: { type: Number, required: true },
      platformFee: { type: Number, required: true },
      duration: { type: Number, required: true },
      specialty: { type: String, required: true },
    },
    medications: [MedicationSchema], 
    followUpDate: { type: Date },
    notes: { type: String },
    diseaseName: { type: String, required: true },
    symptoms: { type: String, required: true },
    testPrescribed: [{ type: String }],
    appointmentDate: { type: String, required: true },
    appointmentTime: { type: String, required: true },
    appointmentDuration: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "canceled"],
      default: "pending",
    },
  },
  { timestamps: true }
);

const PatientTreatmentTemp = mongoose.model("PatientTreatmentTemp", patientTreatmentSchema);

export default PatientTreatmentTemp;
