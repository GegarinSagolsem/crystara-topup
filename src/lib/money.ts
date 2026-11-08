const whole = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** All money is stored as integer paise. ₹240 for whole rupees, ₹199.50 otherwise. */
export const formatINR = (paise: number) => (paise % 100 === 0 ? whole : exact).format(paise / 100);

export const rupeesToPaise = (rupees: number) => Math.round(rupees * 100);

export const discountPercent = (pricePaise: number, comparePaise?: number | null) =>
  comparePaise && comparePaise > pricePaise ? Math.round(((comparePaise - pricePaise) / comparePaise) * 100) : 0;
