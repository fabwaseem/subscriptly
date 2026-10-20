/**
 * Money helpers. Amounts are integer minor units everywhere in the app;
 * this module is the only place that converts to/from display strings.
 */

/** ISO 4217 minor-unit exponents for common currencies (default 2). */
const MINOR_EXPONENTS: Record<string, number> = {
  JPY: 0,
  KRW: 0,
  VND: 0,
  CLP: 0,
  BHD: 3,
  KWD: 3,
  OMR: 3,
  JOD: 3,
};

export function minorExponent(currency: string): number {
  return MINOR_EXPONENTS[currency.toUpperCase()] ?? 2;
}

/** 1299 (USD) -> "$12.99". Uses Intl for locale-correct symbols/grouping. */
export function formatMoney(minor: number, currency: string, locale = "en-US"): string {
  const exponent = minorExponent(currency);
  const major = minor / 10 ** exponent;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency.toUpperCase(),
      minimumFractionDigits: exponent,
      maximumFractionDigits: exponent,
    }).format(major);
  } catch {
    return `${currency.toUpperCase()} ${major.toFixed(exponent)}`;
  }
}

/**
 * Parse a user-typed amount ("12", "12.9", "12.99", "1,299.50") into integer
 * minor units. Returns null when the input is not a valid non-negative amount.
 * String-based parsing avoids binary float errors (e.g. 19.99 * 100).
 */
export function parseMoneyToMinor(input: string, currency: string): number | null {
  const cleaned = input.replace(/[\s,]/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;

  const exponent = minorExponent(currency);
  const [whole, fraction = ""] = cleaned.split(".");
  const padded = (fraction + "0".repeat(exponent)).slice(0, exponent + 1);

  // Round half-up on the first discarded digit when the input has more
  // fractional digits than the currency supports.
  const minorDigits = padded.slice(0, exponent);
  const roundDigit = padded[exponent];
  let minor = Number(whole) * 10 ** exponent + (exponent > 0 ? Number(minorDigits || "0") : 0);
  if (roundDigit && roundDigit >= "5") minor += 1;

  if (!Number.isSafeInteger(minor)) return null;
  return minor;
}

/** Integer minor units -> editable decimal string ("1299" USD -> "12.99"). */
export function minorToDecimalString(minor: number, currency: string): string {
  const exponent = minorExponent(currency);
  if (exponent === 0) return String(minor);
  const sign = minor < 0 ? "-" : "";
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 10 ** exponent);
  const fraction = String(abs % 10 ** exponent).padStart(exponent, "0");
  return `${sign}${whole}.${fraction}`;
}
