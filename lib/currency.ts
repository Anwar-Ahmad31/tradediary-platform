/**
 * Currency display helper.
 *
 * Trade $ amounts were previously hardcoded in a few places
 * (`components/trades/trade-list-view.tsx`,
 * `app/(dashboard)/trades/[id]/page.tsx`) regardless of what the user
 * actually trades in. This formats using the user's own `User.baseCurrency`
 * (see prisma/schema.prisma), which now defaults to "INR" — pass the
 * value you got from `getUserCurrency()` (lib/queries/user.ts).
 *
 * "INR" is formatted with the "en-IN" locale specifically so grouping
 * follows the lakh/crore convention (e.g. ₹1,23,456.78) instead of the
 * Western 1,234,567.89 grouping "en-US" would produce.
 */
export function formatCurrency(
  amount: number,
  currencyCode: string = "INR",
  options: { showPlusSign?: boolean } = {}
): string {
  const locale = currencyCode === "INR" ? "en-IN" : "en-US";

  let formatted: string;
  try {
    formatted = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    // Invalid/unrecognized currency code — fall back rather than crash.
    formatted = `${amount.toFixed(2)} ${currencyCode}`;
  }

  if (options.showPlusSign && amount > 0) {
    return `+${formatted}`;
  }
  return formatted;
}
