import type { CreditPack } from "./packs";
import { formatPrice } from "./packs";

// How customers pay: they message or call this number, get the InstaPay
// account to pay to, pay, and the credits are added from Admin → Users.

/** The contact number for buying credits (call or WhatsApp), as Egyptians write it. */
export const PAYMENT_PHONE = "01558044619";

/** The same number in international form (Egypt +20, leading 0 dropped). */
const PAYMENT_PHONE_INTL = "201558044619";

export const callLink = `tel:+${PAYMENT_PHONE_INTL}`;

/** A WhatsApp chat with the payment number, the message already written. */
export function whatsappLink(text: string): string {
  return `https://wa.me/${PAYMENT_PHONE_INTL}?text=${encodeURIComponent(text)}`;
}

/** The customer's opening message: which pack, and a request for the InstaPay account to pay to. */
export function purchaseMessage(pack: CreditPack, accountEmail: string | undefined): string {
  return [
    `Hi! I'd like to buy the ${pack.name} pack (${pack.credits.toLocaleString("en-US")} credits) for ${formatPrice(pack.priceCents)}.`,
    "Could you send me the InstaPay account to pay to?",
    accountEmail ? `My account email: ${accountEmail}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
