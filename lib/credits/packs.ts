import { GENERATION_COST_CREDITS } from "./pricing";

// Credit packs, paid by InstaPay. The customer sends the pack's price to
// the InstaPay number (see payment.ts), then contacts us; credits are added
// by hand from Admin → Users. Prices live here, so changing one is a code
// change.

export type CreditPack = {
  id: string;
  name: string;
  credits: number;
  /** What the customer pays, in the smallest currency unit (piastres). */
  priceCents: number;
  /** The regular price before the discount, same unit. */
  listPriceCents: number;
  blurb: string;
  popular?: boolean;
};

export const CREDIT_CURRENCY = "egp";

/** The launch discount on every pack. */
export const DISCOUNT_PERCENT = 50;

const egp = (pounds: number) => pounds * 100;
const discounted = (pounds: number) => egp(Math.round(pounds * (1 - DISCOUNT_PERCENT / 100)));

export const CREDIT_PACKS: CreditPack[] = [
  { id: "starter", name: "Starter", credits: 100, listPriceCents: egp(100), priceCents: discounted(100), blurb: "Try it on a few products." },
  { id: "creator", name: "Creator", credits: 1000, listPriceCents: egp(1000), priceCents: discounted(1000), blurb: "For a shop's regular ads.", popular: true },
  { id: "studio", name: "Studio", credits: 5000, listPriceCents: egp(4000), priceCents: discounted(4000), blurb: "Agencies and big catalogues." },
];

export function packById(id: string): CreditPack | undefined {
  return CREDIT_PACKS.find((pack) => pack.id === id);
}

/** How many ad generations a pack buys. */
export function generationsIn(pack: CreditPack): number {
  return Math.floor(pack.credits / GENERATION_COST_CREDITS);
}

export function formatPrice(cents: number, currency = CREDIT_CURRENCY): string {
  const amount = cents / 100;
  if (currency.toLowerCase() === "egp") {
    return `${amount.toLocaleString("en-US", { maximumFractionDigits: cents % 100 === 0 ? 0 : 2 })} EGP`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(amount);
}
