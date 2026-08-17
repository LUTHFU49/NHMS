import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Building2, Phone, CalendarClock, Eye, Clock3, CheckCircle2, MessageCircle, ArrowRight, TrendingUp, ShieldCheck, Send, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatKES, HOUSE_TYPE_LABELS } from "@/lib/nhhms-utils";
import { ImageUpload } from "@/components/nhhms/ImageUpload";

export const Route = createFileRoute("/_authenticated/dashboard/landlord")({
  head: () => ({ meta: [{ title: "Landlord dashboard — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: LandlordDash,
});

function LandlordDash() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const landlordQ = useQuery({
    enabled: !!user,
    queryKey: ["me-landlord", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("landlords").select("*").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const propsQ = useQuery({
    enabled: !!landlordQ.data,
    queryKey: ["landlord-props", landlordQ.data?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("properties")
        .select("id, title, rent_kes, house_type, status, verification_status, cover_image_url, house_code, estates(name)")
        .eq("landlord_id", landlordQ.data!.id)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const bookingStatsQ = useQuery({
    enabled: !!landlordQ.data && (propsQ.data?.length ?? 0) > 0,
    queryKey: ["landlord-booking-stats", landlordQ.data?.id, propsQ.data?.map((p) => p.id).join(",")],
    queryFn: async () => {
      const ids = (propsQ.data ?? []).map((p) => p.id);
      const { data, error } = await supabase.from("bookings").select("id,status,scheduled_at,created_at,property_id").in("property_id", ids);
      if (error) throw error;
      return data ?? [];
    },
  });

  const notificationQ = useQuery({
    enabled: !!user,
    queryKey: ["landlord-unread-notifications", user?.id],
    queryFn: async () => {
      const { count, error } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user!.id).is("read_at", null);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const becomeLandlord = useMutation({
    mutationFn: async (v: { business_name: string; payout_phone: string; id_number: string }) => {
      const { error: e1 } = await supabase.from("landlords").insert({ user_id: user!.id, ...v });
      if (e1) throw e1;
      const { error: e2 } = await supabase.from("user_roles").insert({ user_id: user!.id, role: "landlord" });
      // 23505 = role already granted; ignore, anything else is a real failure
      if (e2 && e2.code !== "23505" && !e2.message.toLowerCase().includes("duplicate")) throw e2;
    },
    onSuccess: () => {
      toast.success("You're set up as a landlord.");
      qc.invalidateQueries({ queryKey: ["me-landlord"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (landlordQ.isLoading) {
    return <div className="min-h-screen"><SiteHeader /><div className="max-w-3xl mx-auto p-10">Loading…</div></div>;
  }

  if (!landlordQ.data) return <BecomeLandlordForm onSubmit={(v) => becomeLandlord.mutate(v)} pending={becomeLandlord.isPending} />;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <div className="rounded-[28px] bg-gradient-to-br from-primary/10 via-background to-accent/10 border border-border/60 p-6 sm:p-8 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Landlord workspace</p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight">Manage your rental business.</h1>
              <p className="mt-2 max-w-2xl text-muted-foreground">Track listings, viewing requests and activity from one place.</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><TrendingUp className="h-4 w-4 text-primary" /> Real-time marketplace activity</div>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
          {[
            [Building2, "Listings", propsQ.data?.length ?? 0, "Total properties"],
            [Clock3, "Pending", bookingStatsQ.data?.filter((b) => b.status === "requested").length ?? 0, "Viewing requests"],
            [CheckCircle2, "Approved", bookingStatsQ.data?.filter((b) => b.status === "approved").length ?? 0, "Upcoming viewings"],
            [MessageCircle, "Alerts", notificationQ.data ?? 0, "Unread notifications"],
          ].map(([Icon, label, value, hint]) => {
            const I = Icon as typeof Building2;
            return <Card key={label as string} className="border-border/60 bg-card/70"><CardContent className="p-4 sm:p-5"><div className="flex items-center justify-between"><div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary"><I className="h-4 w-4" /></div><span className="text-2xl font-semibold">{value as number}</span></div><div className="mt-3 font-medium">{label as string}</div><div className="text-xs text-muted-foreground">{hint as string}</div></CardContent></Card>;
          })}
        </div>
        <VerificationBanner
          properties={propsQ.data ?? []}
        />

        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">My properties</h2>
            <p className="mt-1 text-muted-foreground">{landlordQ.data.business_name || "Landlord account"}</p>
          </div>
          <NewPropertyDialog landlordId={landlordQ.data.id} onCreated={() => qc.invalidateQueries({ queryKey: ["landlord-props"] })} />
        </div>

        <div className="mt-8 grid gap-4">
          {propsQ.data && propsQ.data.length > 0 ? propsQ.data.map((p) => (
            <Card key={p.id}><CardContent className="p-4 flex gap-4">
              <div className="h-20 w-28 rounded-md bg-muted overflow-hidden shrink-0">
                {p.cover_image_url && <img src={p.cover_image_url} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <div className="font-semibold line-clamp-1">{p.title}</div>
                    <div className="text-xs text-muted-foreground">{(p.estates as { name: string } | null)?.name} · {HOUSE_TYPE_LABELS[p.house_type]} · <span className="font-mono">{p.house_code}</span></div>
                  </div>
                  <div className="flex gap-1.5">
                    <Badge variant="outline" className="capitalize">{p.status.replace("_", " ")}</Badge>
                    <Badge className={p.verification_status === "verified" ? "bg-success/15 text-success border-0" : "bg-warning/15 text-warning-foreground border-0"}>
                      {p.verification_status.replace("_", " ")}
                    </Badge>
                  </div>
                </div>
                <div className="mt-2 text-sm text-primary font-semibold">{formatKES(p.rent_kes)}/mo</div>
              </div>
              <div className="shrink-0 self-center">
                {p.verification_status !== "verified" && p.verification_status !== "pending" && (
                  <SubmitVerificationButton propertyId={p.id} onSubmitted={() => qc.invalidateQueries({ queryKey: ["landlord-props", landlordQ.data?.id] })} />
                )}
              </div>
            </CardContent></Card>
          )) : (
            <Card><CardContent className="py-16 text-center text-muted-foreground">
              <Building2 className="h-10 w-10 mx-auto opacity-40 mb-3" />
              No properties yet. Click <span className="font-medium text-foreground">Add property</span> to submit your first listing for verification.
            </CardContent></Card>
          )}
        </div>

        <ViewingRequests propertyIds={(propsQ.data ?? []).map((p) => p.id)} />
      </div>
      <SiteFooter />
    </div>
  );
}

function SubmitVerificationButton({ propertyId, onSubmitted }: { propertyId: string; onSubmitted: () => void }) {
  const [pending, setPending] = useState(false);
  const submit = async () => {
    setPending(true);
    const { error } = await supabase.from("properties").update({
      verification_status: "pending",
      status: "pending_verification",
    }).eq("id", propertyId);
    setPending(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Property submitted for verification.");
    onSubmitted();
  };
  return <Button size="sm" variant="outline" onClick={submit} disabled={pending}><Send className="h-4 w-4" />{pending ? "Submitting…" : "Submit for verification"}</Button>;
}

function VerificationBanner({ properties }: { properties: Array<{ id: string; title: string; verification_status: string }> }) {
  const verified = properties.filter((p) => p.verification_status === "verified").length;
  const pending = properties.filter((p) => p.verification_status === "pending").length;
  const rejected = properties.filter((p) => p.verification_status === "rejected").length;
  const needsSubmission = properties.filter((p) => p.verification_status === "unverified" || p.verification_status === "rejected");
  return (
    <Card className="mb-8 overflow-hidden border-primary/15 bg-gradient-to-r from-primary/5 via-card to-card">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><ShieldCheck className="h-5 w-5" /></div>
            <div>
              <div className="flex items-center gap-2 flex-wrap"><h2 className="font-semibold">Verification center</h2><Badge variant="secondary">{verified} verified</Badge>{pending > 0 && <Badge variant="outline">{pending} under review</Badge>}{rejected > 0 && <Badge variant="destructive">{rejected} needs attention</Badge>}</div>
              <p className="mt-1 text-sm text-muted-foreground">Verified listings receive the NHHMS trust badge and become eligible for public discovery.</p>
            </div>
          </div>
          {needsSubmission.length > 0 && <div className="flex items-center gap-2 rounded-xl bg-warning/10 px-3 py-2 text-sm"><AlertCircle className="h-4 w-4 text-warning" />{needsSubmission.length} listing{needsSubmission.length === 1 ? "" : "s"} ready for submission</div>}
        </div>
      </CardContent>
    </Card>
  );
}

function ViewingRequests({ propertyIds }: { propertyIds: string[] }) {
  const qc = useQueryClient();

  useEffect(() => {
    if (propertyIds.length === 0) return;
    const channel = supabase
      .channel(`landlord-viewing-requests-${propertyIds.join("-")}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, (payload) => {
        const row = (payload.new ?? payload.old) as { property_id?: string } | null;
        if (row?.property_id && propertyIds.includes(row.property_id)) {
          void qc.invalidateQueries({ queryKey: ["landlord-bookings"] });
        }
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [propertyIds.join(","), qc]);
  const { data, isLoading } = useQuery({
    enabled: propertyIds.length > 0,
    queryKey: ["landlord-bookings", propertyIds.join(",")],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, status, contact_phone, message, scheduled_at, created_at, properties(title, house_code)")
        .in("property_id", propertyIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const setStatus = useMutation({
    mutationFn: async (v: { id: string; status: "approved" | "cancelled" | "completed" }) => {
      const { error } = await supabase.rpc("landlord_update_booking_status", {
        p_booking_id: v.id,
        p_new_status: v.status,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Request updated — the tenant has been notified.");
      qc.invalidateQueries({ queryKey: ["landlord-bookings"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const pending = (data ?? []).filter((b) => b.status === "requested").length;

  return (
    <section className="mt-12">
      <div className="flex items-center gap-2 flex-wrap">
        <h2 className="text-2xl font-semibold tracking-tight">Viewing requests</h2>
        {pending > 0 && <Badge className="bg-accent/15 text-accent border-0">{pending} new</Badge>}
      </div>
      <p className="mt-1 text-muted-foreground">Requests from tenants who want to view your homes.</p>

      <div className="mt-6 grid gap-3">
        {isLoading ? (
          Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-24 rounded-[20px] border border-border bg-card animate-pulse" />)
        ) : data && data.length > 0 ? (
          data.map((b) => {
            const p = b.properties as { title: string; house_code: string } | null;
            return (
              <Card key={b.id}>
                <CardContent className="p-4 flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-semibold line-clamp-1">{p?.title ?? "Property"}</div>
                    <div className="text-xs text-muted-foreground">
                      <span className="font-mono">{p?.house_code}</span> · requested {new Date(b.created_at).toLocaleString("en-KE")}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                      <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-muted-foreground" />{b.contact_phone}</span>
                      <span className="flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />{b.scheduled_at ? new Date(b.scheduled_at).toLocaleString("en-KE") : "Flexible"}</span>
                    </div>
                    {b.message && <p className="mt-2 text-sm text-muted-foreground">“{b.message}”</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">{b.status.replace("_", " ")}</Badge>
                    {b.status === "requested" && (
                      <>
                        <Button size="sm" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: b.id, status: "approved" })}>Approve</Button>
                        <Button size="sm" variant="outline" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: b.id, status: "cancelled" })}>Decline</Button>
                      </>
                    )}
                    {b.status === "approved" && (
                      <Button size="sm" variant="outline" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: b.id, status: "completed" })}>Mark viewed</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <CalendarClock className="h-8 w-8 mx-auto opacity-40 mb-3" />
            No viewing requests yet. You'll be notified here as soon as a tenant asks to view one of your homes.
          </CardContent></Card>
        )}
      </div>
    </section>
  );
}

function BecomeLandlordForm({ onSubmit, pending }: { onSubmit: (v: { business_name: string; payout_phone: string; id_number: string }) => void; pending: boolean }) {
  const [form, setForm] = useState({ business_name: "", payout_phone: "", id_number: "" });
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-md px-4 sm:px-6 py-16">
        <h1 className="text-2xl font-semibold tracking-tight">Become a landlord</h1>
        <p className="mt-1 text-sm text-muted-foreground">Set up your landlord profile so you can list properties for verification.</p>
        <div className="mt-6 space-y-3">
          <div><Label>Business or trading name</Label><Input value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} className="mt-1" placeholder="e.g. Wanjiku Rentals" /></div>
          <div><Label>National ID number</Label><Input value={form.id_number} onChange={(e) => setForm({ ...form, id_number: e.target.value })} className="mt-1" /></div>
          <div><Label>M-Pesa payout phone</Label><Input value={form.payout_phone} onChange={(e) => setForm({ ...form, payout_phone: e.target.value })} className="mt-1" placeholder="07XX XXX XXX" /></div>
          <Button className="w-full" disabled={pending || !form.business_name} onClick={() => onSubmit(form)}>{pending ? "Setting up…" : "Continue"}</Button>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

const propertySchema = z.object({
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().max(2000).optional(),
  estate_id: z.string().uuid(),
  house_type: z.string(),
  house_number: z.string().trim().max(30).optional(),
  bedrooms: z.coerce.number().int().min(0).max(20),
  bathrooms: z.coerce.number().int().min(0).max(20),
  rent_kes: z.coerce.number().min(0),
  deposit_kes: z.coerce.number().min(0),
  cover_image_url: z.string().url().optional().or(z.literal("")),
});

function NewPropertyDialog({ landlordId, onCreated }: { landlordId: string; onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const { data: estates } = useQuery({
    queryKey: ["estates-list"],
    queryFn: async () => (await supabase.from("estates").select("id, name").eq("is_active", true).order("name")).data ?? [],
  });
  const [form, setForm] = useState<Record<string, string>>({
    title: "", description: "", estate_id: "", house_type: "one_bedroom",
    house_number: "", bedrooms: "1", bathrooms: "1", rent_kes: "", deposit_kes: "0", cover_image_url: "",
  });

  const create = useMutation({
    mutationFn: async () => {
      const v = propertySchema.parse(form);
      const { error } = await supabase.from("properties").insert({
        landlord_id: landlordId,
        title: v.title,
        description: v.description || null,
        estate_id: v.estate_id,
        house_type: v.house_type as never,
        house_number: v.house_number || null,
        bedrooms: v.bedrooms,
        bathrooms: v.bathrooms,
        rent_kes: v.rent_kes,
        deposit_kes: v.deposit_kes,
        cover_image_url: v.cover_image_url || null,
        status: "pending_verification",
        house_code: "",
      } as never);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Property submitted for verification."); setOpen(false); onCreated(); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="h-4 w-4" />Add property</Button></DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>New property</DialogTitle></DialogHeader>
        <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
          <div><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Spacious 2BR near Nyeri Town" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Estate *</Label>
              <Select value={form.estate_id} onValueChange={(v) => setForm({ ...form, estate_id: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{estates?.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>House type *</Label>
              <Select value={form.house_type} onValueChange={(v) => setForm({ ...form, house_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(HOUSE_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div><Label>House #</Label><Input value={form.house_number} onChange={(e) => setForm({ ...form, house_number: e.target.value })} /></div>
            <div><Label>Bedrooms</Label><Input type="number" value={form.bedrooms} onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} /></div>
            <div><Label>Bathrooms</Label><Input type="number" value={form.bathrooms} onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Rent (KES) *</Label><Input type="number" value={form.rent_kes} onChange={(e) => setForm({ ...form, rent_kes: e.target.value })} /></div>
            <div><Label>Deposit (KES)</Label><Input type="number" value={form.deposit_kes} onChange={(e) => setForm({ ...form, deposit_kes: e.target.value })} /></div>
          </div>
          <div><Label>Cover photo</Label><ImageUpload className="mt-1" label="Cover photo" value={form.cover_image_url} onChange={(url) => setForm({ ...form, cover_image_url: url })} /></div>
          <div><Label>Description</Label><Textarea rows={3} maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => create.mutate()} disabled={create.isPending}>{create.isPending ? "Submitting…" : "Submit for verification"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
