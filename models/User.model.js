import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  dob: {
    type: Date,
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
  },
  address: {
    type: String,
  },
  city: {
    type: String,
  },
  state: {
    type: String,
  },
  country: {
    type: String,
  },
  mobile: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    index: true,
    lowercase: true,
    trim: true,
  },
  isVerified: {
    type: Boolean,
    default: false,
  },
  status: {
    type: Boolean,
    default: true,
  },
  password: {
    type: String,
    required: true,
  },
  profileUrl: {
    type: String,
  },
  lastActiveAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true, 
});


userSchema.methods.generateHashPassword = async function () {
  const saltRounds = 10; 
  this.password = await bcrypt.hash(this.password, saltRounds);
};


userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};


userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  await this.generateHashPassword();
  next();
});

const User = mongoose.model('User', userSchema);

export default User;