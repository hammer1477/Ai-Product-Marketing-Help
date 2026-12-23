import type { CreditPack } from "./packs";
import { formatPrice } from "./packs";

// How customers pay: InstaPay to this number, then a call or WhatsApp to
// the same number so the credits can be added from Admin → Users.

/** The InstaPay number, as Egyptians write it. */
export const PAYMENT_PHONE = "01558044619";

/** The same number in international form (Egypt +20, leading 0 dropped). */
const PAYMENT_PHONE_INTL = "201558044619";

export const callLink = `tel:+${PAYMENT_PHONE_INTL}`;

/** A WhatsApp chat with the payment number, the message already written. */
export function whatsappLink(text: string): string {
  return `https://wa.me/${PAYMENT_PHONE_INTL}?text=${encodeURIComponent(text)}`;
}

/** The message a customer sends after paying — everything needed to credit the right account. */
export function purchaseMessage(pack: CreditPack, accountEmail: string | undefined): string {
  return [
    `Hi! I sent ${formatPrice(pack.priceCents)} by InstaPay for the ${pack.name} pack (${pack.credits.toLocaleString("en-US")} credits).`,
    accountEmail ? `My account email: ${accountEmail}` : "",
    "Screenshot of the transfer attached.",
  ]
    .filter(Boolean)
    .join("\n");
}
