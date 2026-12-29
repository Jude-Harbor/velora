export const USERNAME_RE = /^[a-z][a-z0-9_]{2,19}$/;

export function normalizeUsername(input: string) {
  return input.trim().toLowerCase().replace(/^@/, '');
}

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
