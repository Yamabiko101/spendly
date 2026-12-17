// Turns user text into a safe regular expression that matches it literally.
// Without this, a search like "c++" or "(" would crash the query or match the wrong things.
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// "  Coffee   with Ana " -> "Coffee with Ana"
export function normalizeSpaces(text) {
  return text.trim().replace(/\s+/g, ' ');
}
