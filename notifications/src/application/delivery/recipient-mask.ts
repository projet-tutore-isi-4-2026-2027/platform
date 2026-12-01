import type { Channel } from '../common/channel.js';

/** +237690123456 -> +237 6** *** 456 (country code, first digit and last 3 digits are kept). */
export function maskPhoneNumber(phone: string): string {
  const cameroon = /^\+(237)(\d)\d*(\d{3})$/.exec(phone);
  if (cameroon) return `+${cameroon[1]} ${cameroon[2]}** *** ${cameroon[3]}`;
  const digits = phone.replace(/\D/g, '');
  return digits.length <= 3
    ? '***'
    : `${'*'.repeat(Math.min(digits.length - 3, 9))}${digits.slice(-3)}`;
}

/** marie.ngo@example.com -> m***@example.com */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  return at <= 0 ? '***' : `${email[0]}***${email.slice(at)}`;
}

export function maskRecipient(channel: Channel, recipient: string): string {
  return channel === 'SMS' ? maskPhoneNumber(recipient) : maskEmail(recipient);
}
