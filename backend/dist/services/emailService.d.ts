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
export declare function sendEmail({ to, subject, text }: SendEmailInput): Promise<{
    mode: 'smtp' | 'console';
}>;
export {};
//# sourceMappingURL=emailService.d.ts.map