const fmt = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return '₹ 0.00';
  return fmt.format(Number(amount)).replace('₹', '₹ ');
}
