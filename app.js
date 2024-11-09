import express from "express";
import cookieParser from "cookie-parser";

const app = express();
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());

app.get("/", (req, res) => {
  res.send("Welcome to the ClinicCare API!");
});

// Routes import
import adminRouter from "./routes/Admin.router.js";
import commonRouter from "./routes/Common.router.js";
import doctorRouter from "./routes/Doctor.router.js";
import userRouter from "./routes/User.router.js";
import platformRouter from "./routes/PlatformFee.router.js";
import appointmentRouter from "./routes/Appointment.router.js";
import transactionRouter from "./routes/Transaction.router.js";

// Routes declaration
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1", commonRouter);
app.use("/api/v1/doctor", doctorRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/platformfee", platformRouter);
app.use("/api/v1/appointment", appointmentRouter);
app.use("/api/v1/transaction", transactionRouter);

export { app };
