import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  mobile: {
    type: String,
    unique: true,
    trim: true,
  },
  password: {
    type: String,
  
  },
  degree: {
    type: String,

  },
  licenseNumber: {
    type: String,
    unique: true,
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'], 
  
  },
  dob: {
    type: Date,

  },
  specialization: {
    type: String,

  },
  status: {
    type: Boolean,
       default: true,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  profileUrl: {
    type: String, 
  },
  experience: {
    type: Number,
  },
  highlights: {
    type: [String], 
  },
  likes: {
    type: String,
     },
  signatureUrl: {
    type: String, 
  },
  licenseUrl: {
    type: String, 
  },
  degreeUrl: {
    type: String, 
  },
}, {
  timestamps: true, // Automatically add createdAt and updatedAt fields
});

// Create a model from the schema
const Doctor = mongoose.model('Doctor', doctorSchema);

export default Doctor;
