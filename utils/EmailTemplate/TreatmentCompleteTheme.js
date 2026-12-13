import {
  BRAND_COLORS,
  renderButton,
  renderEmailLayout,
  renderKeyValueTable,
  renderParagraph,
  renderSectionTitle,
} from "./emailLayout.js";

const renderMedicationsTable = (medications = []) => {
  if (!Array.isArray(medications) || medications.length === 0) {
    return renderKeyValueTable([["Medications", "No medications prescribed"]]);
  }

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border:1px solid ${BRAND_COLORS.border};border-radius:10px;overflow:hidden;border-collapse:separate;margin:0 0 12px 0;">
      <tr>
        <th style="padding:10px 12px;font-size:12px;font-weight:700;color:${BRAND_COLORS.subtle};background-color:${BRAND_COLORS.surface};border-bottom:1px solid ${BRAND_COLORS.border};text-align:left;">Medicine</th>
        <th style="padding:10px 12px;font-size:12px;font-weight:700;color:${BRAND_COLORS.subtle};background-color:${BRAND_COLORS.surface};border-bottom:1px solid ${BRAND_COLORS.border};text-align:left;">Dose</th>
        <th style="padding:10px 12px;font-size:12px;font-weight:700;color:${BRAND_COLORS.subtle};background-color:${BRAND_COLORS.surface};border-bottom:1px solid ${BRAND_COLORS.border};text-align:left;">Routine</th>
        <th style="padding:10px 12px;font-size:12px;font-weight:700;color:${BRAND_COLORS.subtle};background-color:${BRAND_COLORS.surface};border-bottom:1px solid ${BRAND_COLORS.border};text-align:left;">Duration</th>
      </tr>
      ${medications
        .map(
          (med, idx) => `
        <tr>
          <td style="padding:9px 12px;font-size:12px;color:${BRAND_COLORS.text};border-bottom:${idx === medications.length - 1 ? "none" : `1px solid ${BRAND_COLORS.border}`};text-align:left;">${med.name || "N/A"}</td>
          <td style="padding:9px 12px;font-size:12px;color:${BRAND_COLORS.text};border-bottom:${idx === medications.length - 1 ? "none" : `1px solid ${BRAND_COLORS.border}`};text-align:left;">${med.dose || "N/A"}</td>
          <td style="padding:9px 12px;font-size:12px;color:${BRAND_COLORS.text};border-bottom:${idx === medications.length - 1 ? "none" : `1px solid ${BRAND_COLORS.border}`};text-align:left;">${med.routine || "N/A"}</td>
          <td style="padding:9px 12px;font-size:12px;color:${BRAND_COLORS.text};border-bottom:${idx === medications.length - 1 ? "none" : `1px solid ${BRAND_COLORS.border}`};text-align:left;">${med.duration || "N/A"} days</td>
        </tr>
      `
        )
        .join("")}
    </table>
  `;
};

export const appointmentCompletedTemplate = (data) => {
  const dob = data.user.dob ? new Date(data.user.dob) : null;
  const dobString = dob ? dob.toISOString().split("T")[0] : "N/A";

  const followUpDate = data.treatmentDetails.followUpDate
    ? new Date(data.treatmentDetails.followUpDate)
    : null;
  const followUpDateString = followUpDate
    ? followUpDate.toISOString().split("T")[0]
    : "N/A";

  const testPrescribed = Array.isArray(data.treatmentDetails.testPrescribed)
    ? data.treatmentDetails.testPrescribed
    : [];

  return renderEmailLayout({
    badge: "Consultation Summary",
    title: "Appointment Completed",
    headerBg: BRAND_COLORS.primary,
    maxWidth: 620,
    bodyHtml: `
      ${renderParagraph(`Hello ${data.user.name}, your appointment with <strong>Dr. ${data.doctor.name}</strong> has been completed successfully.`)}

      ${renderSectionTitle("Patient Information")}
      ${renderKeyValueTable([
        ["Name", data.user.name || "N/A"],
        ["Date of Birth", dobString],
        ["Gender", data.user.gender || "N/A"],
        ["Email", data.user.email || "N/A"],
        ["Phone", data.user.mobile || "N/A"],
      ])}

      ${renderSectionTitle("Appointment Details")}
      ${renderKeyValueTable([
        ["Appointment No.", data.appointment.appointmentNumber || "N/A"],
        ["Date", data.appointment.appointmentDate || "N/A"],
        ["Time", data.appointment.appointmentTime || "N/A"],
        ["Treatment", data.appointment.service.treatmentName || "N/A"],
        ["Specialty", data.appointment.service.specialty || "N/A"],
      ])}

      ${renderSectionTitle("Diagnosis & Symptoms")}
      ${renderKeyValueTable([
        ["Disease / Diagnosis", data.treatmentDetails.diseaseName || "N/A"],
        ["Symptoms", data.treatmentDetails.symptoms || "N/A"],
      ])}

      ${renderSectionTitle("Medications Prescribed")}
      ${renderMedicationsTable(data.treatmentDetails.medications)}

      ${renderSectionTitle("Tests Prescribed")}
      ${renderKeyValueTable(
        testPrescribed.length > 0
          ? testPrescribed.map((test, idx) => [`Test ${idx + 1}`, test || "N/A"])
          : [["Tests", "No tests prescribed"]]
      )}

      ${renderSectionTitle("Follow-up Details")}
      ${renderKeyValueTable([
        ["Follow-up Date", followUpDateString],
        ["Notes", data.treatmentDetails.notes || "N/A"],
      ])}

      ${renderSectionTitle("Payment Summary")}
      ${renderKeyValueTable([
        ["Transaction ID", data.transactionDetails.txnId || "N/A"],
        ["Status", data.transactionDetails.methodRes?.data?.state || "N/A"],
        ["Payment Method", data.transactionDetails.paymentMethod || "N/A"],
        ["Fees", `₹${data.appointment.service.fees || 0}`],
        ["Platform Fee", `₹${data.appointment.service.platformFee || 0}`],
        ["Total Paid", `<strong>₹${(data.appointment.service.fees || 0) + (data.appointment.service.platformFee || 0)}</strong>`],
      ])}

      ${renderParagraph(`We wish you a speedy recovery! Please share your feedback for <strong>Dr. ${data.doctor.name}</strong>.`)}
      ${renderButton("Rate Your Doctor", `https://clinic-care-three.vercel.app/user/doctor-rating/${data.doctorId}`)}
    `,
    footerNote: "Thank you for trusting ClinicCare with your healthcare.",
  });
};

export const appointmentRejectTemplate = (data) => {
  const dob = data.treatment.userId.dob ? new Date(data.treatment.userId.dob) : null;
  const dobString = dob ? dob.toISOString().split("T")[0] : "N/A";
  const appointment = data.AppData;
  const transaction = data.treatment.transactionId;
  const doctor = data.AppData.doctorId;

  return renderEmailLayout({
    badge: "Appointment Update",
    title: "Appointment Rejected",
    headerBg: BRAND_COLORS.danger,
    maxWidth: 620,
    bodyHtml: `
      ${renderParagraph(`Hello ${data.treatment.userId.name}, we regret to inform you that your appointment with <strong>Dr. ${doctor.name}</strong> on <strong>${appointment.appointmentDate}</strong> has been rejected.`)}

      ${renderSectionTitle("Patient Information")}
      ${renderKeyValueTable([
        ["Name", data.treatment.userId.name || "N/A"],
        ["Date of Birth", dobString],
        ["Gender", data.treatment.userId.gender || "N/A"],
        ["Email", data.treatment.userId.email || "N/A"],
        ["Phone", data.treatment.userId.mobile || "N/A"],
      ])}

      ${renderSectionTitle("Appointment Details")}
      ${renderKeyValueTable([
        ["Appointment No.", appointment.appointmentNumber || "N/A"],
        ["Date", appointment.appointmentDate || "N/A"],
        ["Time", appointment.appointmentTime || "N/A"],
        ["Treatment", appointment.service.treatmentName || "N/A"],
        ["Specialty", appointment.service.specialty || "N/A"],
      ])}

      ${renderSectionTitle("Transaction & Payment")}
      ${renderKeyValueTable([
        ["Transaction ID", transaction.txnId || "N/A"],
        ["Status", transaction.methodRes?.data?.state || "N/A"],
        ["Amount", `₹${transaction.amount ? (transaction.amount / 100).toFixed(2) : "0.00"}`],
        ["Payment Method", transaction.paymentMethod || "N/A"],
        ["Total Amount", `<strong>₹${(appointment.service.fees || 0) + (appointment.service.platformFee || 0)}</strong>`],
      ])}

      ${renderParagraph("If you have any questions regarding this update or refund, please contact our support team.", "center", "0")}
    `,
    footerNote: "Thank you for choosing ClinicCare.",
  });
};

export const sendPaymentUrlTemplate = (data) => {
  const appointment = data.AppData;
  const doctor = data.AppData.doctorId;

  return renderEmailLayout({
    badge: "Payment Request",
    title: "Complete Your Payment",
    headerBg: BRAND_COLORS.success,
    maxWidth: 600,
    bodyHtml: `
      ${renderParagraph(`Hello ${data.treatment.userId.name}, your appointment with <strong>Dr. ${doctor.name}</strong> has been created. Complete the payment below to confirm your consultation.`)}

      ${renderSectionTitle("Appointment Details")}
      ${renderKeyValueTable([
        ["Service", appointment.service.treatmentName || "N/A"],
        ["Doctor", doctor.name ? `Dr. ${doctor.name}` : "N/A"],
        ["Clinic", appointment.clinicName || "N/A"],
        ["Consultation Fee", `₹${appointment.service.fees || 0}`],
        ["Platform Fee", `₹${appointment.service.platformFee || 0}`],
        ["Total Due", `<strong>₹${(appointment.service.fees || 0) + (appointment.service.platformFee || 0)}</strong>`],
      ])}

      ${renderButton("Pay Now", data.paymentUrl, BRAND_COLORS.success)}
      ${renderParagraph("If you didn&apos;t make this booking, you can safely ignore this email.", "center", "0")}
    `,
    footerNote: "Secure payment link generated by ClinicCare.",
  });
};
