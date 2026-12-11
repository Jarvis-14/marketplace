// Intl.NumberFormat with 'en-IN' gives Indian digit grouping: 1,499 and 1,00,000.
const rupee = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const formatPrice = (amount) => rupee.format(amount);

// The database id is a plain number; customers see a friendlier reference like MKT-000007.
export const formatOrderId = (id) => `MKT-${String(id).padStart(6, '0')}`;
