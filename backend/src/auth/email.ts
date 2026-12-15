/** Emails are stored trimmed and lowercased so lookups and uniqueness are case-insensitive. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
