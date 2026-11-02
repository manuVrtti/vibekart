// Sends emails and SMS through the email service (the fake one in mocks/ while developing).
import { log } from "./logger";

const MOCKS_URL = process.env.MOCKS_URL || "http://localhost:4000";

export async function sendEmail(to: string, subject: string, text: string) {
  const res = await fetch(`${MOCKS_URL}/email/send`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.EMAIL_API_KEY}`,
    },
    body: JSON.stringify({ to, subject, text }),
  });
  if (!res.ok) throw new Error(`Email service error ${res.status}`);
  log(`Email "${subject}" sent to ${to}`);
}

export async function sendSms(phone: string, text: string) {
  const res = await fetch(`${MOCKS_URL}/sms/send`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.EMAIL_API_KEY}`,
    },
    body: JSON.stringify({ to: phone, text }),
  });
  if (!res.ok) throw new Error(`SMS service error ${res.status}`);
}
