import {
  BRAND_COLORS,
  renderButton,
  renderEmailLayout,
  renderFallbackLink,
  renderInfoBox,
  renderKeyValueTable,
  renderOtpBox,
  renderParagraph,
  renderSectionTitle,
} from "./emailLayout.js";

export const adminLoginOtpSendTemplate = (otp, email) =>
  renderEmailLayout({
    badge: "Admin Verification",
    title: "Verify Your Admin Account",
    bodyHtml: `
      ${renderParagraph("Use the one-time verification code below to complete your admin verification.")}
      ${renderOtpBox(otp, BRAND_COLORS.primary)}
      ${renderParagraph("This code expires in <strong>15 minutes</strong>. Do not share it with anyone.", "center", "0")}
    `,
    footerNote: `This email was sent to ${email}.`,
  });

export const adminLoginPermissionTemplate = (name, permission, email) =>
  renderEmailLayout({
    badge: "Admin Access",
    title: `Welcome, ${name}!`,
    bodyHtml: `
      ${renderParagraph("Your administrator access on ClinicCare has been activated with the following permission level:")}
      ${renderInfoBox(`<strong>Assigned Permission:</strong> <span style="text-transform:capitalize;color:${BRAND_COLORS.primary};font-weight:700;">${permission}</span>`)}
      ${renderParagraph("Click below to sign in to your admin dashboard.")}
      ${renderButton("Log In to ClinicCare", "https://clinic-care-three.vercel.app/auth/login")}
    `,
    footerNote: `This email was sent to ${email}. If you didn't expect this access, contact support.`,
  });

export const forgotPasswordOtpTemplate = (otp, email) =>
  renderEmailLayout({
    badge: "Password Reset",
    title: "Reset Your Password",
    bodyHtml: `
      ${renderParagraph("We received a request to reset your ClinicCare password. Enter this 6-digit code to continue:")}
      ${renderOtpBox(otp, BRAND_COLORS.danger)}
      ${renderParagraph("This code expires in <strong>15 minutes</strong>. If you didn&apos;t request a reset, you can safely ignore this email.", "center", "0")}
    `,
    footerNote: `This email was sent to ${email}.`,
  });

export const passwordChangeConfirmationTemplate = (email) =>
  renderEmailLayout({
    badge: "Security Update",
    title: "Password Changed Successfully",
    headerBg: BRAND_COLORS.success,
    bodyHtml: `
      ${renderParagraph("Your ClinicCare account password has been updated successfully.")}
      ${renderInfoBox("If you did not make this change, please contact our support team immediately to secure your account.", "#fecaca", "#fef2f2")}
      ${renderButton("Sign In to Your Account", "https://clinic-care-three.vercel.app/auth/login", BRAND_COLORS.primary)}
    `,
    footerNote: `This email was sent to ${email}.`,
  });

export const loginOtpTemplate = (otp, email) =>
  renderEmailLayout({
    badge: "Login Verification",
    title: "Your Login OTP Code",
    bodyHtml: `
      ${renderParagraph("Use the one-time code below to sign in to your ClinicCare account:")}
      ${renderOtpBox(otp, BRAND_COLORS.primary)}
      ${renderParagraph("This code expires in <strong>15 minutes</strong>. Never share your OTP with anyone.", "center", "0")}
    `,
    footerNote: `This email was sent to ${email}. If you didn&apos;t try to sign in, ignore this email.`,
  });

export const doctorAccountCreateTemplate = (name, email, password) =>
  renderEmailLayout({
    badge: "Doctor Onboarding",
    title: "Welcome to ClinicCare!",
    bodyHtml: `
      ${renderParagraph(`Dear Dr. ${name}, your ClinicCare account has been created. Use these credentials to sign in:`)}
      ${renderKeyValueTable([
        ["Email", email],
        ["Temporary Password", `<span style="font-family:monospace;font-weight:700;color:${BRAND_COLORS.danger};">${password}</span>`],
      ])}
      ${renderParagraph("Please change your password after your first login to keep your account secure.")}
      ${renderButton("Sign In to Portal", "https://clinic-care-three.vercel.app/auth/login")}
    `,
    footerNote: `This email was sent to ${email}.`,
  });

export const completedDoctorAccountTemplate = (name, email) =>
  renderEmailLayout({
    badge: "Verification Approved",
    title: `Congratulations, Dr. ${name}!`,
    headerBg: BRAND_COLORS.success,
    bodyHtml: `
      ${renderParagraph("Your doctor application has been verified and approved. You can now add clinics, manage services, and accept appointments on ClinicCare.")}
      ${renderButton("Open Doctor Dashboard", "https://clinic-care-three.vercel.app/auth/login", BRAND_COLORS.success)}
    `,
    footerNote: `This email was sent to ${email}. Thank you for joining ClinicCare!`,
  });

export const rejectedDoctorAccountTemplate = (name, email, reason) =>
  renderEmailLayout({
    badge: "Application Update",
    title: "Application Needs Changes",
    headerBg: BRAND_COLORS.danger,
    bodyHtml: `
      ${renderParagraph(`Dear Dr. ${name}, we could not approve your verification application at this time.`)}
      ${renderInfoBox(`<strong>Reason:</strong> ${reason}`, "#fecaca", "#fef2f2")}
      ${renderParagraph("You can update and re-upload your documents for another review from your account.")}
      ${renderButton("Review Application", "https://clinic-care-three.vercel.app/auth/login", BRAND_COLORS.primary)}
    `,
    footerNote: `This email was sent to ${email}.`,
  });

export const bannedDoctorAccountTemplate = (name, reason, email) =>
  renderEmailLayout({
    badge: "Account Status",
    title: "Account Suspended",
    headerBg: BRAND_COLORS.danger,
    bodyHtml: `
      ${renderParagraph(`Dear Dr. ${name}, your ClinicCare account has been suspended.`)}
      ${renderInfoBox(`<strong>Reason:</strong> ${reason}`, "#fecaca", "#fef2f2")}
      ${renderParagraph("If you believe this is a mistake, please reach out to our support team for assistance.", "center", "0")}
    `,
    footerNote: `This email was sent to ${email}.`,
  });

export const userVerificationTemplate = (name, verificationLink) =>
  renderEmailLayout({
    badge: "Email Verification",
    title: `Welcome, ${name || "there"}!`,
    bodyHtml: `
      ${renderParagraph("Thanks for creating your ClinicCare account. Confirm your email address below to activate your account and start booking appointments.")}
      ${renderButton("Verify Email Address", verificationLink)}
      ${renderParagraph("This verification link will expire in <strong>1 hour</strong>.", "center", "0")}
      ${renderFallbackLink("Button not working?", verificationLink)}
    `,
    footerNote: "If you didn't create a ClinicCare account, you can safely ignore this email.",
  });

export const appointmentConfirmationTemplate = (
  savedAppointment,
  username,
  appointmentNumber,
  clinicData,
  doctorName,
  merchantTransactionId
) =>
  renderEmailLayout({
    badge: "Appointment Confirmed",
    title: "Booking Confirmed",
    headerBg: BRAND_COLORS.success,
    maxWidth: 600,
    bodyHtml: `
      ${renderParagraph(`Hello ${username}, your appointment with <strong>Dr. ${doctorName}</strong> at <strong>${clinicData.name}</strong> is confirmed.`)}
      ${renderSectionTitle("Appointment Summary")}
      ${renderKeyValueTable([
        ["Appointment No.", appointmentNumber],
        ["Transaction ID", merchantTransactionId],
        ["Treatment", savedAppointment.service.treatmentName],
        ["Specialty", savedAppointment.service.specialty],
        ["Date", savedAppointment.appointmentDate],
        ["Time", savedAppointment.appointmentTime],
        ["Consultation Fee", `₹${savedAppointment.service.fees}`],
        ["Platform Fee", `₹${savedAppointment.service.platformFee}`],
        ["Grand Total", `<strong>₹${savedAppointment.service.fees + savedAppointment.service.platformFee}</strong>`],
      ])}
      ${renderSectionTitle("Clinic Address")}
      ${renderInfoBox(clinicData.address || "Available in your appointment details")}
      ${renderButton("View Clinic on Maps", `https://www.google.com/maps?q=${clinicData.lat},${clinicData.long}`, BRAND_COLORS.primary)}
    `,
    footerNote: "If you did not book this appointment, please contact our support team.",
  });

export const transactionFailedTemplate = (
  AppointmentTemp,
  username,
  doctorName,
  merchantTransactionId
) =>
  renderEmailLayout({
    badge: "Payment Update",
    title: "Transaction Failed",
    headerBg: BRAND_COLORS.danger,
    maxWidth: 600,
    bodyHtml: `
      ${renderParagraph(`Hello ${username}, we could not process your payment for the appointment with <strong>Dr. ${doctorName}</strong>.`)}
      ${renderSectionTitle("Transaction & Appointment Details")}
      ${renderKeyValueTable([
        ["Transaction ID", merchantTransactionId],
        ["Treatment", AppointmentTemp.service.treatmentName],
        ["Specialty", AppointmentTemp.service.specialty],
        ["Date", AppointmentTemp.appointmentDate],
        ["Time", AppointmentTemp.appointmentTime],
        ["Consultation Fee", `₹${AppointmentTemp.service.fees}`],
        ["Platform Fee", `₹${AppointmentTemp.service.platformFee}`],
        ["Grand Total", `<strong>₹${AppointmentTemp.service.fees + AppointmentTemp.service.platformFee}</strong>`],
      ])}
      ${renderParagraph("No amount has been confirmed for this booking. You can try booking again from your account.", "center", "0")}
    `,
    footerNote: "If any amount was debited, it will be reviewed by our support team.",
  });
