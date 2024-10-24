// for local
// import multer from "multer";

// const storage = multer.diskStorage({
//     destination: function (req, file, cb) {
//       cb(null, "./public/temp")
//     },
//     filename: function (req, file, cb) {
      
//       cb(null, file.originalname)
//     }
//   })
  
// export const upload = multer({ 
//     storage, 
// })


// for server
import multer from "multer";
import path from "path";

// Set up multer to store files in the temporary directory (/tmp)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "/tmp"); // Store files in the /tmp directory (ephemeral)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname)); // Generate a unique filename
  }
});

export const upload = multer({ 
  storage 
});
