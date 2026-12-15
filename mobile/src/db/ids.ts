/**
 * Client-generated ids for synced tables, so sync is idempotent (the same row sent twice
 * keeps one id). A random version-4 UUID; ids only need to be unique, not secret.
 */
export function newId(random: () => number = Math.random): string {
  const hex = (n: number): string => Math.floor(n * 16).toString(16);
  const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
  return template.replace(/[xy]/g, (c) => {
    const digit = hex(random());
    return c === 'x' ? digit : ((parseInt(digit, 16) & 0x3) | 0x8).toString(16);
  });
}

/** Timestamps are stored in UTC as ISO 8601 text with milliseconds. */
export function utcNow(now: () => Date = () => new Date()): string {
  return now().toISOString();
}
