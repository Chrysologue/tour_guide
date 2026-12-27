import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

/**
 * Sends emails through the agency's Gmail account.
 *
 * Settings (backend .env file):
 *   GMAIL_USER          the Gmail address, e.g. levoyageurdemadagascar@gmail.com
 *   GMAIL_APP_PASSWORD  a Google "App Password" (16 characters), NOT the normal Gmail password
 *   MAIL_FROM_NAME      optional sender name shown to visitors (default: "Malaso Voyageur")
 *
 * Without GMAIL_USER / GMAIL_APP_PASSWORD, in development the email is only printed in the
 * terminal ("test mode"). In production a missing configuration is an error, so a reply is
 * never recorded as sent when it was not.
 *
 * To switch to another provider later (Resend, Brevo...), only this file needs to change.
 */

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
};

let transporter: Transporter | null = null;

function getCredentials(): { user: string; pass: string } | null {
  const user = process.env.GMAIL_USER?.trim();
  // Google shows app passwords in groups ("abcd efgh ijkl mnop"): spaces are removed
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
  return user && pass ? { user, pass } : null;
}

export async function sendEmail({ to, subject, text }: SendEmailInput): Promise<{ mode: 'smtp' | 'console' }> {
  const credentials = getCredentials();

  if (!credentials) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Email is not configured (GMAIL_USER / GMAIL_APP_PASSWORD).');
    }

    console.log(
      ['--- EMAIL (test mode, not sent) ---', `To: ${to}`, `Subject: ${subject}`, '', text, '-----------------------------------'].join('\n')
    );
    return { mode: 'console' };
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: credentials.user, pass: credentials.pass },
      // Do not leave the dashboard waiting if Gmail does not answer
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }

  const fromName = (process.env.MAIL_FROM_NAME?.trim() || 'Malaso Voyageur').replace(/["\r\n]/g, '');

  await transporter.sendMail({
    from: `"${fromName}" <${credentials.user}>`,
    to,
    subject,
    text,
    replyTo: credentials.user, // if the visitor answers, it goes to the agency mailbox
  });

  return { mode: 'smtp' };
}
