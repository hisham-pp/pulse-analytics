/**
 * Extracts numeric value from a string, removing percentage symbols, commas, etc.
 * @param value - String that may contain numbers and symbols
 * @returns Extracted number or null if no valid number found
 */
export function extractNumber(value: string | number): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value !== "string") {
    return null;
  }

  // Remove whitespace
  const trimmed = value.trim();

  // Extract digits (including decimals and negative sign)
  const match = trimmed.match(/-?\d+(?:[\.,]\d+)?/);

  if (!match) {
    return null;
  }

  // Replace comma with period for parsing (handle European format)
  const normalized = match[0].replace(",", ".");
  const num = parseFloat(normalized);

  return Number.isFinite(num) ? num : null;
}

/**
 * Formats a value for display with NumberFlow
 * @param value - Value to format (string with optional symbols or number)
 * @returns Object with numeric value, prefix, suffix and original, or null if invalid
 */
export interface FormattedNumber {
  value: number;
  prefix: string; // e.g., "$", "£", etc.
  suffix: string; // e.g., "%", " sessions", etc.
  original: string;
}

export function formatNumberForFlow(value: string | number): FormattedNumber | null {
  const original = String(value);
  const extracted = extractNumber(value);

  if (extracted === null) {
    return null;
  }

  // Find the position of the number in the original string
  const numberMatch = original.match(/-?\d+(?:[\.,]\d+)?/);
  if (!numberMatch || numberMatch.index === undefined) {
    return null;
  }

  const numberStart = numberMatch.index;
  const numberEnd = numberStart + numberMatch[0].length;

  // Extract prefix (everything before the number)
  const prefix = original.substring(0, numberStart).trim();

  // Extract suffix (everything after the number)
  const suffix = original.substring(numberEnd).trim();

  return {
    value: extracted,
    prefix,
    suffix,
    original,
  };
}

/**
 * Checks if a value contains a valid number
 */
export function isValidNumber(value: string | number): boolean {
  return extractNumber(value) !== null;
}
