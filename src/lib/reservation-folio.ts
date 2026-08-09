/**
 * PG Arrivals store balance in notes ("Balance due €X · Paid €Y").
 * Live-db keeps expectedBalance / amountPaid as fields.
 */

const BALANCE_RE = /Balance due\s*€\s*([0-9]+(?:\.[0-9]+)?)/i;
const PAID_RE = /Paid\s*€\s*([0-9]+(?:\.[0-9]+)?)/i;

export function parseFolioFromNotes(notes: string | null | undefined): {
  expectedBalance?: number;
  amountPaid?: number;
} {
  if (!notes?.trim()) return {};
  const balanceMatch = notes.match(BALANCE_RE);
  const paidMatch = notes.match(PAID_RE);
  const expectedBalance = balanceMatch
    ? Number(balanceMatch[1])
    : undefined;
  const amountPaid = paidMatch ? Number(paidMatch[1]) : undefined;
  return {
    expectedBalance: Number.isFinite(expectedBalance)
      ? expectedBalance
      : undefined,
    amountPaid: Number.isFinite(amountPaid) ? amountPaid : undefined,
  };
}

/** totalCharge for createStay — sum of paid + balance when either is set. */
export function folioTotalCharge(input: {
  expectedBalance?: number;
  amountPaid?: number;
}): number | undefined {
  if (
    input.expectedBalance === undefined &&
    input.amountPaid === undefined
  ) {
    return undefined;
  }
  return (input.amountPaid ?? 0) + (input.expectedBalance ?? 0);
}
