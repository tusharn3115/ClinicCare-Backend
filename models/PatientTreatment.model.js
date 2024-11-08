import mongoose from "mongoose";

const { Schema } = mongoose;

// Medication Schema for better structure
const MedicationSchema = new Schema({
  name: { type: String, required: true },
  dosage: { type: String, required: true },
  frequency: { type: String },
  route: { type: String },
  duration: { type: Number },
});

// Treatment Details Schema for more modularity
const TreatmentDetailSchema = new Schema(
  {
    diagnosis: { type: String, required: true },
    treatmentPlan: { type: String, required: true },
    medications: [MedicationSchema],
    followUpDate: { type: Date },
    notes: { type: String },
    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    appointmentId: { type: Schema.Types.ObjectId, ref: "Appointment", required: true },
    diseaseName: { type: String, required: true },
    status: {
      type: String,
      enum: ["in progress", "completed", "paused"],
      default: "in progress",
    },
    treatmentOutcome: { type: String },
  },
  { timestamps: true }
);

const patientTreatmentSchema = new Schema(
  {
    patientId: {
      type: Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    treatmentDetails: [TreatmentDetailSchema], // Referencing TreatmentDetailSchema here
  },
  { timestamps: true }
);

const PatientTreatment = mongoose.model("PatientTreatment", patientTreatmentSchema);

export default PatientTreatment;

// {
//     "patientId": "60b9e2e87acb552bbf5738d1",
//     "doctorId": "60b9e2e87acb552bbf5738d2",
//     "treatmentDetails": [
//       {
//         "diagnosis": "Hypertension",
//         "treatmentPlan": "Lifestyle changes and medication management",
//         "medications": [
//           {
//             "name": "Amlodipine",
//             "dosage": "5mg",
//             "frequency": "once a day",
//             "route": "oral",
//             "duration": 30
//           },
//           {
//             "name": "Losartan",
//             "dosage": "50mg",
//             "frequency": "once a day",
//             "route": "oral",
//             "duration": 30
//           }
//         ],
//         "followUpDate": "2024-12-10T00:00:00.000Z",
//         "notes": "Monitor blood pressure and lifestyle changes.",
//         "serviceId": "60b9e2e87acb552bbf5738d3",
//         "appointmentId": "60b9e2e87acb552bbf5738d4",
//         "diseaseName": "Hypertension",
//         "status": "in progress",
//         "treatmentOutcome": "Pending"
//       },
//       {
//         "diagnosis": "Type 2 Diabetes",
//         "treatmentPlan": "Diet modification and insulin therapy",
//         "medications": [
//           {
//             "name": "Metformin",
//             "dosage": "500mg",
//             "frequency": "twice a day",
//             "route": "oral",
//             "duration": 30
//           },
//           {
//             "name": "Insulin Glargine",
//             "dosage": "10 units",
//             "frequency": "once a day",
//             "route": "subcutaneous",
//             "duration": 30
//           }
//         ],
//         "followUpDate": "2024-12-15T00:00:00.000Z",
//         "notes": "Check blood sugar levels and adjust dosage as necessary.",
//         "serviceId": "60b9e2e87acb552bbf5738d5",
//         "appointmentId": "60b9e2e87acb552bbf5738d6",
//         "diseaseName": "Diabetes Mellitus",
//         "status": "in progress",
//         "treatmentOutcome": "Pending"
//       }
//     ]
//   }
