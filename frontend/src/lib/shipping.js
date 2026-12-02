// Delivery options offered at checkout.
// Edit prices and wording here: Cart and Checkout both read this file.
export const SHIPPING_METHODS = [
  { id: "standard", name: "Standard Delivery", note: "2–5 days, Addis Ababa", fee: 150 },
  { id: "express", name: "Express Delivery", note: "Within 24 hours, Addis Ababa", fee: 300 },
];

export const getShippingMethod = (id) =>
  SHIPPING_METHODS.find((m) => m.id === id) || SHIPPING_METHODS[0];