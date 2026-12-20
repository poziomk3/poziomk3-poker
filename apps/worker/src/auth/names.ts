/** A display name from untrusted input: trimmed, at most 20 characters, empty when not a string. */
export const cleanName = (name: unknown): string => (typeof name === 'string' ? name.trim().slice(0, 20) : '');
