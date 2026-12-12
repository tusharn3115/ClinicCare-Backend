import { v2 as cloudinary } from "cloudinary";

let configured = false;

const ensureConfig = () => {
  if (!configured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    configured = true;
  }
};

const streamUpload = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    stream.end(buffer);
  });

// Accepts a multer file object (with .buffer) OR a raw Buffer.
export const uploadOnCloudinary = async (file) => {
  ensureConfig();
  const buffer = Buffer.isBuffer(file) ? file : file?.buffer;

  if (!buffer) {
    return { statusCode: 400, message: "Invalid file provided." };
  }

  try {
    const response = await streamUpload(buffer, {
      resource_type: "auto",
      folder: "clinicCare",
    });

    return { statusCode: 200, message: "File uploaded successfully.", data: response };
  } catch (error) {
    console.error("Error uploading file to Cloudinary: ", error);
    return { statusCode: 500, message: "Error uploading file to Cloudinary.", error: error.message };
  }
};

export const uploadImageToCloudinary = uploadOnCloudinary;

export const getCloudinary = () => {
  ensureConfig();
  return cloudinary;
};
