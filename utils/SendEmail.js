import { Resend } from "resend";

let resend;

const getResendClient = () => {
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
};

export const sendEmail = async (to, subject, html) => {
  const client = getResendClient();
  const { data, error } = await client.emails.send({
    from: "ClinicCare <noreply@tushaar.me>",
    to,
    subject,
    html,
  });

  if (error) {
    console.error("Resend email error:", error);
    throw new Error(error.message);
  }

  return data;
};
