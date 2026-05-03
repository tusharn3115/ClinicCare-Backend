import nodemailer from "nodemailer";

const user = process.env.EMAIL_USER?.trim();
const pass = process.env.EMAIL_PASS?.replace(/\s+/g, "");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: { user, pass },
});

transporter.verify((err) => {
  if (err) console.error("SMTP verify failed:", err.message);
  else console.log("SMTP ready as", user);
});

export const sendEmail = async (to, subject, html) => {
  return transporter.sendMail({
    from: `ClinicCare <${user}>`,
    to,
    subject,
    html,
  });
};
