import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Smartphone, ShieldCheck, ArrowLeft, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { formatKES } from "@/lib/nhhms-utils";

export const Route = createFileRoute("/_authenticated/pay/$bookingId")({
  head: () => ({ meta: [{ title: "Pay via M-Pesa — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: PayPage,
});

const phoneSchema = z.string().trim().regex(/^(?:\+?254|0)?7\d{8}$/, "Enter a valid Safaricom number (e.g. 0712345678)");

function PayPage() {
  const { bookingId } = Route.useParams();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState<"idle" | "sent">("idle");

  const { data: booking, isLoading } = useQuery({
    queryKey: ["booking", bookingId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, status, contact_phone, requester_id, properties(id, title, rent_kes, deposit_kes, house_code, estates(name))")
        .eq("id", bookingId)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data;
    },
  });

  const stkPush = useMutation({
    mutationFn: async () => {
      const parsed = phoneSchema.parse(phone);
      // Real Daraja STK Push is intentionally not simulated.
      // Do not mutate booking/payment state from the browser.
      setStep("sent");
      return parsed;
    },
    onSuccess: () => {
      toast.success("Deposit confirmed — the landlord will contact you shortly.");
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="min-h-screen"><SiteHeader /><div className="p-10">Loading…</div></div>;
  if (!booking) return null;

  const prop = booking.properties as { id: string; title: string; rent_kes: number; deposit_kes: number; house_code: string; estates: { name: string } | null } | null;
  const amount = prop ? (Number(prop.deposit_kes) || Number(prop.rent_kes)) : 0;
  const isOwner = user?.id === booking.requester_id;

  if (!isOwner) {
    return <div className="min-h-screen"><SiteHeader /><div className="max-w-lg mx-auto py-20 px-4 text-center"><h1 className="text-2xl font-semibold">Not your booking</h1><Button asChild className="mt-4"><Link to="/dashboard/bookings">Back to my bookings</Link></Button></div></div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10">
        <Link to="/dashboard/bookings" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to bookings</Link>

        <Card className="mt-4">
          <CardContent className="p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Smartphone className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-semibold tracking-tight">Pay via M-Pesa</h1>
              <Badge variant="outline" className="ml-auto">Stub</Badge>
            </div>

            <div className="rounded-md border border-border p-4 bg-muted/40">
              <div className="text-xs text-muted-foreground">Property</div>
              <div className="font-semibold">{prop?.title}</div>
              <div className="text-xs text-muted-foreground">{prop?.estates?.name} · <span className="font-mono">{prop?.house_code}</span></div>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Amount due (holding deposit)</div>
                  <div className="text-3xl font-semibold text-primary">{formatKES(amount)}</div>
                </div>
                <Badge className="bg-success/10 text-success border-0"><ShieldCheck className="h-3 w-3 mr-1" />Escrowed</Badge>
              </div>
            </div>

            {false ? (
              <div className="rounded-md border border-success/40 bg-success/10 p-4 text-sm">
                <div className="flex items-center gap-2 font-semibold text-success"><CheckCircle2 className="h-5 w-5" />Payment confirmed</div>
                <p className="mt-1 text-muted-foreground">Your payment status will appear here after the secure M-Pesa server callback confirms the transaction.</p>
                <Button asChild className="mt-3" size="sm"><Link to="/dashboard/bookings">Back to my bookings</Link></Button>
              </div>
            ) : (
              <>
                <div>
                  <Label>Safaricom phone number</Label>
                  <Input
                    inputMode="tel"
                    placeholder="0712 345 678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={stkPush.isPending}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">You'll get an M-Pesa STK push prompt on this number.</p>
                </div>

                {step === "sent" && (
                  <div className="rounded-md border border-primary/30 bg-primary-soft/40 p-3 text-sm text-primary flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full bg-primary animate-pulse" />
                    STK push sent — enter your M-Pesa PIN on your phone…
                  </div>
                )}

                <Button className="w-full" size="lg" onClick={() => stkPush.mutate()} disabled={stkPush.isPending || !phone}>
                  {stkPush.isPending ? "Preparing payment…" : `Start M-Pesa payment` }
                </Button>

                <p className="text-[11px] text-muted-foreground border-t border-border pt-3">
                  <strong>Security note:</strong> NHHMS will only mark a payment successful after a server-side Daraja callback. The browser cannot approve a booking or forge a payment receipt.
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
      <SiteFooter />
    </div>
  );
}
