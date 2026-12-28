const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** Such as "$625,000". */
export function formatMoney(amount: number): string {
  return money.format(amount);
}
