import type { PreSignUpTriggerHandler } from 'aws-lambda';

/**
 * The gate on who can have an account at all.
 *
 * Haven is students only, and this is the check that makes that true. The
 * client runs the same rule so someone is told before a round trip, but a
 * client check is a courtesy; this one decides.
 */
const PUBLIC_DOMAINS = new Set([
  'gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com',
  'live.com', 'proton.me', 'protonmail.com', 'icloud.com', 'rediffmail.com',
]);

export function isCollegeEmail(email: string): boolean {
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2) return false;
  // An empty local part still split into two, so "@college.ac.in" passed the
  // domain rule and was accepted as a student.
  if (!parts[0]) return false;
  const domain = parts[1];
  if (!domain || !domain.includes('.')) return false;
  if (PUBLIC_DOMAINS.has(domain)) return false;
  return /\.(ac\.in|edu|edu\.in|ernet\.in)$/.test(domain);
}

export const handler: PreSignUpTriggerHandler = async (event) => {
  const email = event.request.userAttributes['email'] ?? '';
  if (!isCollegeEmail(email)) {
    // Cognito shows this message to the person, so it says what to do rather
    // than what went wrong.
    throw new Error('Use your college address, the one ending in .ac.in or .edu.');
  }
  return event;
};
