import { logger } from '../logger.js';

/**
 * Email stub. Replace the body with Nodemailer / Resend / SES.
 * In development the message is written to the log so you can copy reset links.
 */
export async function sendMail({ to, subject, text }) {
  logger.info({ to, subject, text }, 'mail (stub, not actually sent)');
}
