import { Resend } from 'resend';
import 'server-only';

type Email = {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};

export const sendEmail = async ({ to, subject, text, html, replyTo }: Email) => {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') {
      console.error(`RESEND_API_KEY is not set, so the email "${subject}" was not sent.`);
    } else {
      console.log('RESEND_API_KEY is not set, so this email was only logged:', {
        to,
        subject,
        text,
      });
    }
    return false;
  }

  if (!from) {
    console.error(`EMAIL_FROM is not set, so the email "${subject}" was not sent.`);
    return false;
  }

  try {
    // The SDK hands API errors back in `error` instead of throwing them.
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to,
      subject,
      text,
      html,
      replyTo,
    });

    if (error) {
      console.error(`Resend refused the email "${subject}":`, error);
      return false;
    }

    return true;
  } catch (error) {
    console.error(`Sending the email "${subject}" failed:`, error);
    return false;
  }
};
