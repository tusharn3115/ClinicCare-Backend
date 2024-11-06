import mongoose from "mongoose";

const { Schema } = mongoose;

const AppointmentSchema = new Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
    },
    contactNumber: {
      type: String,
    },
    lat: {
      type: Number,
    },
    long: {
      type: Number,
    },
    state: {
      type: String,
    },
    city: {
      type: String,
    },
    country: {
      type: String,
    },
    fullAddress: {
      type: Object,
    },
    day: [
      {
        name: {
          type: String,
        },
        openingTime: {
          type: String,
          validate: {
            validator: function (value) {
              return this.status === "closed" || value;
            },
            message: "Opening time is required when the status is not closed.",
          },
        },
        closingTime: {
          type: String,
          validate: {
            validator: function (value) {
              return this.status === "closed" || value;
            },
            message: "Closing time is required when the status is not closed.",
          },
        },
        status: {
          type: String,
          enum: ["open", "closed"],
        },
      },
    ],
    clinicPhotos: {
      type: [String],
    },
    workPhotos: {
      type: [String],
    },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
    },
  },
  { timestamps: true }
);

const Appointment = mongoose.model("Appointment", AppointmentSchema);

export default Appointment;
