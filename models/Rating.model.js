import mongoose from "mongoose";
import moment from "moment-timezone"; 

const ratingSchema = new mongoose.Schema(
  {
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      // This validates that the number has one decimal place (e.g., 4.5, 3.2)
      validate: {
        validator: (value) => {
          // Ensure that the rating can be a floating point number with up to one decimal
          return /^(\d(\.\d{1})?)$/.test(value); 
        },
        message: "Rating must be between 1 and 5, with one decimal place if applicable.",
      },
    },
    comment: {
      type: String,
      required: false,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
    date: {
      type: String,
      default: () => moment.tz("Asia/Kolkata").format("Do MMM, YYYY"),
    },
  },
  { timestamps: true }
);

const Rating = mongoose.model("Rating", ratingSchema);

export default Rating;
