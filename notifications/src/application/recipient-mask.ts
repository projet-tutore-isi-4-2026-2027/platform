import type { Channel } from './notification.js';

/** +237690123456 -> +237 6** *** 456 (keeps the country code, the first digit and the last 3). */
export function maskPhoneNumber(phone: string): string {
  const match = /^\+(237)(\d)(\d*)(\d{3})$/.exec(phone);
  if (match) return `+${match[1]} ${match[2]}** *** ${match[4]}`;
  const digits = phone.replace(/\D/g, '');
  return digits.length <= 3
    ? '***'
    : `${'*'.repeat(Math.min(digits.length - 3, 9))}${digits.slice(-3)}`;
}

/** marie.ngo@example.com -> m***@example.com */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at <= 0) return '***';
  return `${email[0]}***${email.slice(at)}`;
}

export function maskRecipient(channel: Channel, recipient: string): string {
  return channel === 'SMS' ? maskPhoneNumber(recipient) : maskEmail(recipient);
}
