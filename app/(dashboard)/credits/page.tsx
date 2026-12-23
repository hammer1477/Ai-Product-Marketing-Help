import { redirect } from "next/navigation";
import { MessageCircle, Phone, Sparkles } from "lucide-react";
import { createClient } from "@/lib/db/supabase/server";
import { getCreditBalance } from "@/lib/credits/getBalance";
import { formatCredits } from "@/lib/credits/format";
import { GENERATION_COST_CREDITS } from "@/lib/credits/pricing";
import { CREDIT_PACKS, DISCOUNT_PERCENT, formatPrice, generationsIn } from "@/lib/credits/packs";
import { PAYMENT_PHONE, callLink, purchaseMessage, whatsappLink } from "@/lib/credits/payment";
import { getMasterHonorific, getProfile, hasUnlimitedCredits, honorificFor, type Honorific } from "@/lib/profile/getProfile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Txn = {
  id: string;
  type: string;
  amount: number;
  status: string;
  created_at: string;
  generation_jobs: { kind: string } | null;
};

function describe(txn: Txn, h: Honorific): { label: string; delta: string; muted?: boolean } | null {
  const n = Number(txn.amount);
  switch (txn.type) {
    case "purchase":
      return { label: "Credit pack purchase", delta: `+${n.toLocaleString("en-US")}` };
    case "grant":
      return { label: "Free credits", delta: `+${n.toLocaleString("en-US")}` };
    case "gift":
      return { label: `A gift from the ${h.title}`, delta: `+${n.toLocaleString("en-US")}` };
    case "adjust":
      // Credits added by hand after an InstaPay payment arrive as adjustments.
      return { label: n > 0 ? "Credits added" : "Adjustment", delta: `${n > 0 ? "+" : ""}${n.toLocaleString("en-US")}` };
    case "reserve": {
      const what = txn.generation_jobs?.kind === "photoshoot" ? "Photoshoot shot" : "Ad generation";
      if (txn.status === "refunded") return { label: `${what} failed — refunded`, delta: "0", muted: true };
      if (txn.status === "pending") return { label: `${what} in progress`, delta: `−${n.toLocaleString("en-US")}`, muted: true };
      return { label: what, delta: `−${n.toLocaleString("en-US")}` };
    }
    default:
      return null;
  }
}

export default async function CreditsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/credits");

  const [{ balance, reserved }, profile, { data: txns }] = await Promise.all([
    getCreditBalance(user.id),
    getProfile(user.id),
    supabase
      .from("credit_transactions")
      .select("id, type, amount, status, created_at, generation_jobs(kind)")
      .order("created_at", { ascending: false })
      .limit(25),
  ]);
  const unlimited = hasUnlimitedCredits(profile.role);
  // The owner's own honorific; anyone else sees the owner's.
  const honorific = profile.role === "owner" ? honorificFor(profile.gender) : await getMasterHonorific();
  const spendable = Number(balance) - Number(reserved);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Credits</h1>
          <p className="text-muted-foreground">
            Each ad generation uses {GENERATION_COST_CREDITS} credits. Editing, resizing and exporting are free.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Balance</p>
          <p className="text-3xl font-semibold tabular-nums">{unlimited ? "∞" : formatCredits(spendable)}</p>
        </div>
      </div>

      {unlimited && (
        <Card>
          <CardContent className="flex items-center gap-3 py-2 text-sm">
            <Sparkles className="size-4" />
            {profile.role === "family"
              ? "You're royal family — everything is on the house, unlimited, forever. Nothing to buy."
              : `You're the ${honorific.title} — unlimited credits, nothing to buy.`}
          </CardContent>
        </Card>
      )}
      {(!unlimited || profile.role === "owner") && (
        <section className="flex flex-col gap-3">
          {profile.role === "owner" && (
            <p className="rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">
              Preview: this is what customers see on this page. When someone pays, add their credits from Admin → Users.
            </p>
          )}
          {profile.role === "friend" && (
            <p className="rounded-lg border border-slate-400/40 bg-slate-200/30 px-4 py-3 text-sm dark:bg-slate-300/10">
              You&apos;re a friend of the {honorific.title} — your 10,000 free credits were a gift. Top up below any time.
            </p>
          )}
          <HowToPay />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {CREDIT_PACKS.map((pack) => (
              <Card key={pack.id} className={cn(pack.popular && "ring-2 ring-foreground")}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{pack.name}</CardTitle>
                    <div className="flex gap-1.5">
                      {pack.popular && <Badge variant="outline">Most popular</Badge>}
                      <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">{DISCOUNT_PERCENT}% OFF</Badge>
                    </div>
                  </div>
                  <CardDescription>{pack.blurb}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div>
                    <p className="flex items-baseline gap-2">
                      <span className="text-3xl font-semibold">{formatPrice(pack.priceCents)}</span>
                      <span className="text-base text-muted-foreground line-through">{formatPrice(pack.listPriceCents)}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {pack.credits.toLocaleString("en-US")} credits · about {generationsIn(pack).toLocaleString("en-US")} ads
                    </p>
                  </div>
                  {/* Opens WhatsApp with the order written out: pack, amount and account. */}
                  <Button
                    render={<a href={whatsappLink(purchaseMessage(pack, user.email))} target="_blank" rel="noreferrer" />}
                    nativeButton={false}
                    className="w-full gap-1.5"
                    variant={pack.popular ? "default" : "outline"}
                  >
                    <MessageCircle className="size-4" /> Buy {pack.name}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            One-time payments by InstaPay, no subscription. Credits never expire. Failed generations are refunded automatically.
          </p>
        </section>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
          <CardDescription>Your most recent credit movements.</CardDescription>
        </CardHeader>
        <CardContent>
          {!txns || txns.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing yet.</p>
          ) : (
            <ul className="divide-y">
              {(txns as unknown as Txn[]).map((txn) => {
                const row = describe(txn, honorific);
                if (!row) return null;
                return (
                  <li key={txn.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                    <div>
                      <p className={cn(row.muted && "text-muted-foreground")}>{row.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(txn.created_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </div>
                    <span className={cn("font-medium tabular-nums", row.muted && "text-muted-foreground")}>{row.delta}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/** InstaPay steps and the number to pay and contact. */
function HowToPay() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Pay with InstaPay</CardTitle>
        <CardDescription>How buying credits works:</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
          <li>
            Tap <span className="font-medium">Buy</span> on a pack to message us on WhatsApp, or call{" "}
            <span className="select-all font-semibold tabular-nums">{PAYMENT_PHONE}</span>.
          </li>
          <li>We reply with the InstaPay account to send the payment to.</li>
          <li>Send the payment and the transfer screenshot, and we add the credits to your account.</li>
        </ol>
        <div className="flex flex-wrap items-center gap-2">
          <Button render={<a href={whatsappLink("Hi! I'd like to buy credits. Could you send me the InstaPay account to pay to?")} target="_blank" rel="noreferrer" />} nativeButton={false} className="gap-1.5">
            <MessageCircle className="size-4" /> WhatsApp {PAYMENT_PHONE}
          </Button>
          <Button render={<a href={callLink} />} nativeButton={false} variant="outline" className="gap-1.5">
            <Phone className="size-4" /> Call {PAYMENT_PHONE}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
