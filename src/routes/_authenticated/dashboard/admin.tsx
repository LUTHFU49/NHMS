import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ShieldCheck, X, Building2, Users, Calendar as CalendarIcon, BarChart3, ScrollText, UserCheck, Search, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatKES } from "@/lib/nhhms-utils";

export const Route = createFileRoute("/_authenticated/dashboard/admin")({
  head: () => ({ meta: [{ title: "Admin — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: AdminDash,
});

function AdminDash() {
  const { user, isAdmin, loading } = useAuth();
  const qc = useQueryClient();

  const stats = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [props, avail, book, land, unverifiedLandlords] = await Promise.all([
        supabase.from("properties").select("id", { count: "exact", head: true }).is("deleted_at", null),
        supabase.from("properties").select("id", { count: "exact", head: true }).eq("status", "available").eq("verification_status", "verified"),
        supabase.from("bookings").select("id", { count: "exact", head: true }),
        supabase.from("landlords").select("id", { count: "exact", head: true }),
        supabase.from("landlords").select("id", { count: "exact", head: true }).eq("verified", false),
      ]);
      return { total: props.count ?? 0, available: avail.count ?? 0, bookings: book.count ?? 0, landlords: land.count ?? 0, unverifiedLandlords: unverifiedLandlords.count ?? 0 };
    },
  });

  const pending = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["admin-pending"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("properties")
        .select("id, title, rent_kes, house_code, verification_status, status, estates(name)")
        .in("verification_status", ["unverified", "pending"])
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });

  const landlords = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["admin-landlords-verification"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("landlords")
        .select("id, user_id, business_name, id_number, payout_phone, verified, created_at")
        .eq("verified", false)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      const ids = (data ?? []).map((x) => x.user_id);
      const owners = new Map<string, { full_name: string; phone: string | null }>();
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("id, full_name, phone").in("id", ids);
        for (const p of profs ?? []) owners.set(p.id, { full_name: p.full_name, phone: p.phone });
      }
      return (data ?? []).map((l) => ({ ...l, owner: owners.get(l.user_id) ?? null }));
    },
  });

  const verifyLandlord = useMutation({
    mutationFn: async ({ id, verified }: { id: string; verified: boolean }) => {
      const { error } = await supabase.rpc("admin_set_landlord_verification", {
        p_landlord_id: id,
        p_verified: verified,
      });
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      toast.success(vars.verified ? "Landlord verified." : "Landlord verification revoked.");
      qc.invalidateQueries({ queryKey: ["admin-landlords-verification"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const verify = useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }) => {
      const { error } = await supabase.rpc("admin_set_property_verification", {
        p_property_id: id,
        p_approve: approve,
        p_notes: approve ? "Approved via admin dashboard" : "Rejected via admin dashboard",
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Updated"); qc.invalidateQueries({ queryKey: ["admin-pending"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (loading) return <div className="min-h-screen"><SiteHeader /><div className="p-10">Loading…</div></div>;

  if (!isAdmin()) {
    return (
      <div className="min-h-screen"><SiteHeader />
      <div className="max-w-lg mx-auto py-20 px-4 text-center">
        <h1 className="text-2xl font-semibold">Admin access required</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your account doesn't have the Super Admin or Regional Admin role. Contact NHHMS support to be added.</p>
      </div><SiteFooter /></div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Administration</h1>
            <p className="mt-1 text-muted-foreground">Verify listings, monitor activity, and review reports.</p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm"><Link to="/dashboard/properties"><Building2 className="h-4 w-4" />Properties & bookings</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/dashboard/reports"><BarChart3 className="h-4 w-4" />Reports</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/dashboard/audit"><ScrollText className="h-4 w-4" />Audit log</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/dashboard/operations"><ShieldCheck className="h-4 w-4" />Operations</Link></Button>
            <Button asChild variant="outline" size="sm"><Link to="/dashboard/users"><Users className="h-4 w-4" />Users & content</Link></Button>
          </div>

        </div>

        <div className="mt-8 grid gap-4 grid-cols-2 lg:grid-cols-5">
          <Stat icon={Building2} label="Total properties" value={stats.data?.total ?? "—"} />
          <Stat icon={ShieldCheck} label="Verified & available" value={stats.data?.available ?? "—"} />
          <Stat icon={CalendarIcon} label="Bookings" value={stats.data?.bookings ?? "—"} />
          <Stat icon={Users} label="Landlords" value={stats.data?.landlords ?? "—"} />
          <Stat icon={UserCheck} label="Landlords awaiting verification" value={stats.data?.unverifiedLandlords ?? "—"} />
        </div>

        <VerificationTabs
          properties={pending.data ?? []}
          landlords={landlords.data ?? []}
          onLandlordAction={(id, verified) => verifyLandlord.mutate({ id, verified })}
          landlordPending={verifyLandlord.isPending}
          propertyPending={verify.isPending}
          onPropertyAction={(id, approve) => verify.mutate({ id, approve })}
        />

        <div className="mt-4 space-y-3 hidden">
          {pending.data && pending.data.length > 0 ? pending.data.map((p) => (
            <Card key={p.id}><CardContent className="p-4 flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-0">
                <div className="font-semibold">{p.title}</div>
                <div className="text-xs text-muted-foreground">{(p.estates as { name: string } | null)?.name} · <span className="font-mono">{p.house_code}</span> · {formatKES(p.rent_kes)}/mo</div>
              </div>
              <Badge variant="outline" className="capitalize">{p.verification_status.replace("_", " ")}</Badge>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => verify.mutate({ id: p.id, approve: false })} disabled={verify.isPending}><X className="h-4 w-4" />Reject</Button>
                <Button size="sm" onClick={() => verify.mutate({ id: p.id, approve: true })} disabled={verify.isPending}><ShieldCheck className="h-4 w-4" />Verify</Button>
              </div>
            </CardContent></Card>
          )) : <Card><CardContent className="py-10 text-center text-muted-foreground text-sm">Nothing pending. 🎉</CardContent></Card>}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

function VerificationTabs({
  properties, landlords, onLandlordAction, landlordPending, propertyPending, onPropertyAction,
}: {
  properties: any[];
  landlords: any[];
  onLandlordAction: (id: string, verified: boolean) => void;
  landlordPending: boolean;
  propertyPending: boolean;
  onPropertyAction: (id: string, approve: boolean) => void;
}) {
  const [tab, setTab] = useState<"properties" | "landlords">("properties");
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const filteredProperties = properties.filter((p) => `${p.title} ${p.house_code} ${(p.estates as {name?: string}|null)?.name ?? ""}`.toLowerCase().includes(q));
  const filteredLandlords = landlords.filter((l) => `${l.business_name ?? ""} ${l.owner?.full_name ?? ""} ${l.owner?.phone ?? ""}`.toLowerCase().includes(q));
  return (
    <section className="mt-12">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div><h2 className="text-2xl font-semibold tracking-tight">Verification center</h2><p className="mt-1 text-muted-foreground">Review properties and landlord accounts before they receive the NHHMS trust badge.</p></div>
        <div className="relative w-full sm:w-72"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search verification queue…" className="w-full h-10 rounded-xl border border-border bg-card pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" /></div>
      </div>
      <div className="mt-5 flex gap-2">
        <Button size="sm" variant={tab === "properties" ? "default" : "outline"} onClick={() => setTab("properties")}><Building2 className="h-4 w-4" />Properties ({properties.length})</Button>
        <Button size="sm" variant={tab === "landlords" ? "default" : "outline"} onClick={() => setTab("landlords")}><UserCheck className="h-4 w-4" />Landlords ({landlords.length})</Button>
      </div>
      <div className="mt-5 space-y-3">
        {tab === "properties" && (filteredProperties.length ? filteredProperties.map((p) => (
          <Card key={p.id} className="overflow-hidden"><CardContent className="p-4 sm:p-5"><div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex-1 min-w-0"><div className="flex items-center gap-2 flex-wrap"><h3 className="font-semibold truncate">{p.title}</h3><Badge variant="outline" className="capitalize">{p.verification_status}</Badge></div><div className="mt-1 text-xs text-muted-foreground">{(p.estates as {name?: string}|null)?.name ?? "Unknown estate"} · <span className="font-mono">{p.house_code}</span> · {formatKES(p.rent_kes)}/mo</div></div>
            <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => onPropertyAction(p.id, false)} disabled={propertyPending}><X className="h-4 w-4" />Reject</Button><Button size="sm" onClick={() => onPropertyAction(p.id, true)} disabled={propertyPending}><ShieldCheck className="h-4 w-4" />Verify property</Button></div>
          </div></CardContent></Card>
        )) : <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No property verification requests match your search.</CardContent></Card>)}
        {tab === "landlords" && (filteredLandlords.length ? filteredLandlords.map((l) => (
          <Card key={l.id}><CardContent className="p-4 sm:p-5"><div className="flex flex-col lg:flex-row lg:items-center gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><UserCheck className="h-5 w-5" /></div><div className="flex-1 min-w-0"><h3 className="font-semibold">{l.business_name || l.owner?.full_name || "Landlord account"}</h3><p className="text-sm text-muted-foreground">{l.owner?.full_name || "No profile name"} · {l.owner?.phone || l.payout_phone || "No phone"}</p><p className="mt-1 text-xs text-muted-foreground">Account created {new Date(l.created_at).toLocaleDateString("en-KE")}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => onLandlordAction(l.id, false)} disabled={landlordPending}>Keep pending</Button><Button size="sm" onClick={() => onLandlordAction(l.id, true)} disabled={landlordPending}><CheckCircle2 className="h-4 w-4" />Verify landlord</Button></div></div></CardContent></Card>
        )) : <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No landlord verification requests match your search.</CardContent></Card>)}
      </div>
    </section>
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number | string }) {
  return (
    <Card><CardContent className="p-5">
      <Icon className="h-5 w-5 text-primary" />
      <div className="mt-3 text-2xl font-semibold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </CardContent></Card>
  );
}
