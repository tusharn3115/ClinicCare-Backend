import multer from "multer";

// Configure multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./public/temp");
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`); // Prefix with timestamp to make filenames unique
  }
});

// Create multer instance for multiple file uploads
export const uploadMultiple = multer({ 
  storage,
});