const shortMoney = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** Such as "$8.1M" or "$875K". */
export function formatShortMoney(amount: number): string {
  return shortMoney.format(amount);
}
