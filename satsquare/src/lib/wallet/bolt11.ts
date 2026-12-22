const MSATS_PER_BTC = 100_000_000_000;

const DIVISORS: Record<string, number> = {
  "": 1,
  m: 1_000,
  u: 1_000_000,
  n: 1_000_000_000,
  p: 1_000_000_000_000,
};

/**
 * Reads the amount written in the prefix of a BOLT11 invoice, in sats.
 * Returns null when the text is not an invoice or carries no whole-sat amount.
 */
export function bolt11Sats(invoice: string): number | null {
  const text = invoice.trim().toLowerCase().replace(/^lightning:/, "");
  const separator = text.lastIndexOf("1");
  if (separator < 0) return null;

  const match = /^ln(?:bcrt|bc|tbs|tb)(\d+)([munp]?)$/.exec(text.slice(0, separator));
  if (!match) return null;

  const msats = (Number(match[1]) * MSATS_PER_BTC) / DIVISORS[match[2]];
  const sats = msats / 1000;
  return Number.isSafeInteger(sats) && sats > 0 ? sats : null;
}
