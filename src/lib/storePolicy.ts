// The store's shipping, payment and guarantee terms, in one place.
//
// These numbers and sentences used to be retyped in the shop banner, the cart
// drawer, the checkout page and the product data, which is how the site ended
// up quoting one shipping fee in some places and a different one in others.
// Everything that shows a term to a buyer reads it from here.

/** Indian rupee prices are converted to Nepali rupees at this fixed rate. */
export const INR_TO_NPR = 1.6;

/** Nepali rupees from Indian rupees, at the store's fixed rate. */
export const toNpr = (inr: number): number => Math.round(inr * INR_TO_NPR);

/** Nepali rupees, formatted with the रू mark, e.g. "रू 6,400". */
export const npr = (amount: number): string => `रू ${Math.round(amount).toLocaleString('en-IN')}`;

/** Indian rupees, formatted with the ₹ mark, e.g. "₹4,000". */
export const inr = (amount: number): string => `₹${Math.round(amount).toLocaleString('en-IN')}`;

/** Both currencies together, Nepali rupees first, e.g. "रू 6,400 (₹4,000 INR)". */
export const bothPrices = (amountInr: number): string =>
  `${npr(toNpr(amountInr))} (${inr(amountInr)} INR)`;

// --- Shipping -------------------------------------------------------------

/** Flat shipping and handling per order, in Indian rupees. */
export const SHIPPING_INR = 4000;

/** The same fee in Nepali rupees. */
export const SHIPPING_NPR = toNpr(SHIPPING_INR); // 6,400

export const SHIPPING_LABEL = bothPrices(SHIPPING_INR);

// --- Delivery -------------------------------------------------------------

/** How long delivery takes, counted in working days. */
export const DELIVERY_WINDOW = '10–15 working days';

export const DELIVERY_NOTE =
  'Delivery takes 10 to 15 working days from the Delhi and Mumbai partners to anywhere in Nepal.';

// --- Payment --------------------------------------------------------------

export const PAYMENT_NOTE =
  'Pre-booking in advance only. Orders are placed with the supplier after full payment is received. Cash on delivery is not available.';

export const PAYMENT_SHORT = 'Pre-booking in advance · 100% upfront · No COD';

// --- Guarantees -----------------------------------------------------------

export interface StoreGuarantee {
  id: string;
  title: string;
  text: string;
}

export const GUARANTEES: StoreGuarantee[] = [
  {
    id: 'delivery',
    title: 'On-time delivery, or your money back',
    text: `Delivery takes ${DELIVERY_WINDOW}. If an order is not delivered within that window for any reason, the full amount is refunded.`,
  },
  {
    id: 'quality',
    title: 'Lab-tested quality, or your money back',
    text: 'Every peptide, supplement and anabolic is sourced at top quality with no compromise. If a lab test shows a product is below the stated quality, the order is refunded.',
  },
  {
    id: 'scratch',
    title: 'Scratch codes on every product',
    text: 'Products carry a manufacturer scratch code so you can verify yourself that what arrived is genuine before you use it.',
  },
  {
    id: 'payment',
    title: 'Pre-booking in advance only',
    text: PAYMENT_NOTE,
  },
];

// ── Asking for a price ────────────────────────────────────────────────────
// Supplier rates move between shipments and offers come and go, so the site
// never presents a figure as final: every listing points at WhatsApp for the
// rate of the day. Stock we hold with no settled rate carries priceOnRequest
// and shows ASK_PRICE_LABEL in place of a figure.

export const WHATSAPP_NUMBER = '9779808318864';

export const ASK_PRICE_LABEL = 'Ask for price';

export const PRICE_NOTE =
  'Prices change with each shipment and offers run from time to time. Message us on WhatsApp for the current rate before you pay.';

export const PRICE_NOTE_SHORT = 'Rates change · ask for today\u2019s price and offers';

/** WhatsApp link asking after one product, or the catalogue when none is named. */
export const askPriceUrl = (productName?: string): string => {
  const text = productName
    ? `Namaste! What is the current price for ${productName}? Any offer running on it right now?`
    : 'Namaste! Could you send me your current price list and any offers running right now?';
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
};
