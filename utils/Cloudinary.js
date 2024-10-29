import { v2 as cloudinary } from "cloudinary"; 
import fs from "fs";
import path from "path";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const generateUniqueFilename = (filePath) => {
  const extname = path.extname(filePath);
  const basename = path.basename(filePath, extname);
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.-]/g, ""); 
  return `${basename}-${timestamp}${extname}`;
};

const checkFileExists = (filePath) => {
  return fs.existsSync(filePath);
};

export const uploadOnCloudinary = async (localFilePath) => {
  if (!localFilePath) {
    return { statusCode: 400, message: "Invalid file path provided." };
  }

  const uniqueFilename = generateUniqueFilename(localFilePath);
  const fileWithUniqueName = path.join(path.dirname(localFilePath), uniqueFilename);

  if (checkFileExists(fileWithUniqueName)) {
    console.log(`File with the name ${uniqueFilename} already exists locally.`);
    return { statusCode: 409, message: `File with the name ${uniqueFilename} already exists locally.` };
  }

  try {
    fs.renameSync(localFilePath, fileWithUniqueName);

    const response = await cloudinary.uploader.upload(fileWithUniqueName, {
      resource_type: "auto",
      folder: "clinicCare", 
    });

   
    fs.unlinkSync(fileWithUniqueName);

    return { statusCode: 200, message: "File uploaded successfully.", data: response };
  } catch (error) {
    console.error("Error uploading file to Cloudinary: ", error);


    try {
      if (fs.existsSync(fileWithUniqueName)) {
        fs.unlinkSync(fileWithUniqueName);
      }
    } catch (unlinkError) {
      console.error("Error removing temporary file: ", unlinkError);
    }

    return { statusCode: 500, message: "Error uploading file to Cloudinary.", error: error.message };
  }
};


export const uploadImageToCloudinary = async (file) => {
  if (!file || !file.buffer) {
      return { statusCode: 400, message: "Invalid file provided." };
  }

  try {
      const uploadResponse = await cloudinary.uploader.upload_stream({
          resource_type: "auto", // Automatically handle resource type (image, video, etc.)
          folder: "clinicCare",   // Specify the folder in Cloudinary
      }, (error, result) => {
          if (error) {
              console.error("Error uploading file to Cloudinary: ", error);
              return { statusCode: 500, message: "Error uploading file to Cloudinary.", error: error.message };
          }
          return { statusCode: 200, message: "File uploaded successfully.", data: result };
      });

      // Create a stream and pipe the buffer to Cloudinary
      const stream = cloudinary.uploader.upload_stream(uploadResponse);
      stream.end(file.buffer); // This sends the buffer to Cloudinary

      return uploadResponse; // Return the upload response
  } catch (error) {
      console.error("Error during Cloudinary upload: ", error);
      return { statusCode: 500, message: "Error uploading file to Cloudinary.", error: error.message };
  }
};