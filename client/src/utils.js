export const money = (n) => `₦${Number(n || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;

export const DELIVERY_FEE = Number(import.meta.env.VITE_DELIVERY_FEE ?? 0);
/** A fee of 0 means it depends on the customer's location and is agreed later. */
export const deliveryLabel = (fee) => (Number(fee) > 0 ? money(fee) : 'To be confirmed');

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

export const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '';

export const CATEGORIES = ['Clothing', 'Accessories', 'Shoes', 'Bags'];

export const STATUS = {
  pending_payment: { label: 'Pending payment', cls: 'b-pending' },
  awaiting_verification: { label: 'Awaiting verification', cls: 'b-await' },
  paid: { label: 'Paid', cls: 'b-paid' },
  failed: { label: 'Failed', cls: 'b-failed' },
  cancelled: { label: 'Cancelled', cls: 'b-draft' },
};

/** Stable tint (t1..t4) per product name so placeholders keep their colour. */
export function tintFor(name = '') {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `t${(h % 4) + 1}`;
}

// The store's real contact details. Used by the Contact section and the footer.
export const CONTACT = {
  email: 'aminahodun22@gmail.com',
  phone: '09159967205',
  whatsapp: '2349159967205', // international format, no + or leading 0
  instagram: 'minahkin',
};

/** "Size M · Red" for a cart or order line. */
export const optionText = (i) => [i.size && `Size ${i.size}`, i.color].filter(Boolean).join(' · ');
/** One cart or order line per product, size and colour. */
export const lineKey = (i) => [i.productId || i.product, i.size || '', i.color || ''].join('|');
