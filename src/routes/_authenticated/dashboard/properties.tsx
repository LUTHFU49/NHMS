import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Building2, ShieldCheck, Phone, User, Calendar as CalendarIcon, MapPin, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatKES, HOUSE_TYPE_LABELS } from "@/lib/nhhms-utils";

export const Route = createFileRoute("/_authenticated/dashboard/properties")({
  head: () => ({
    meta: [
      { title: "All Properties & Bookings — Nyeri Home Hub" },
      { name: "description", content: "Admin oversight of every listing, its landlord contact details and all viewing bookings across Nyeri County." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPropertiesPage,
});

type Tab = "properties" | "bookings";

function AdminPropertiesPage() {
  const { isAdmin, loading } = useAuth();
  const [tab, setTab] = useState<Tab>("properties");
  const [onlyVerified, setOnlyVerified] = useState(true);

  const enabled = !loading && isAdmin();

  const properties = useQuery({
    enabled,
    queryKey: ["admin-all-properties", onlyVerified],
    queryFn: async () => {
      let q = supabase
        .from("properties")
        .select(
          "id, title, house_code, house_number, rent_kes, deposit_kes, bedrooms, bathrooms, house_type, status, verification_status, verified_at, created_at, estates(name, county), landlords(id, business_name, payout_phone, verified, user_id)",
        )
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(200);
      if (onlyVerified) q = q.eq("verification_status", "verified");
      const { data, error } = await q;
      if (error) throw error;

      const ids = Array.from(
        new Set((data ?? []).map((p) => (p.landlords as { user_id?: string } | null)?.user_id).filter(Boolean) as string[]),
      );
      const owners = new Map<string, { full_name: string; phone: string | null }>();
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("id, full_name, phone").in("id", ids);
        for (const p of profs ?? []) owners.set(p.id, { full_name: p.full_name, phone: p.phone });
      }
      return (data ?? []).map((p) => ({
        ...p,
        owner: owners.get((p.landlords as { user_id?: string } | null)?.user_id ?? "") ?? null,
      }));
    },
  });

  const bookings = useQuery({
    enabled,
    queryKey: ["admin-all-bookings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select(
          "id, status, contact_phone, message, scheduled_at, created_at, requester_id, properties(id, title, house_code, rent_kes, landlords(business_name, payout_phone, user_id))",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;

      const ids = new Set<string>();
      for (const b of data ?? []) {
        if (b.requester_id) ids.add(b.requester_id);
        const lu = ((b.properties as { landlords?: { user_id?: string } | null } | null)?.landlords ?? null)?.user_id;
        if (lu) ids.add(lu);
      }
      const people = new Map<string, { full_name: string; phone: string | null }>();
      if (ids.size) {
        const { data: profs } = await supabase.from("profiles").select("id, full_name, phone").in("id", Array.from(ids));
        for (const p of profs ?? []) people.set(p.id, { full_name: p.full_name, phone: p.phone });
      }
      return (data ?? []).map((b) => {
        const l = (b.properties as { landlords?: { user_id?: string; business_name?: string | null; payout_phone?: string | null } | null } | null)?.landlords ?? null;
        return {
          ...b,
          requester: people.get(b.requester_id) ?? null,
          landlord: l ? { ...l, owner: people.get(l.user_id ?? "") ?? null } : null,
        };
      });
    },
  });

  if (loading) return <div className="min-h-screen"><SiteHeader /><div className="p-10">Loading…</div></div>;

  if (!isAdmin()) {
    return (
      <div className="min-h-screen"><SiteHeader />
        <div className="max-w-lg mx-auto py-20 px-4 text-center">
          <h1 className="text-2xl font-semibold">Admin access required</h1>
          <p className="mt-2 text-sm text-muted-foreground">This page is limited to Super Admin and Regional Admin accounts.</p>
        </div><SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Properties & bookings</h1>
            <p className="mt-1 text-muted-foreground">Read-only oversight with landlord contact details. Verification happens on the Administration page.</p>
          </div>
          <Button asChild variant="outline" size="sm"><Link to="/dashboard/admin"><ShieldCheck className="h-4 w-4" />Verification queue</Link></Button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button size="sm" variant={tab === "properties" ? "default" : "outline"} onClick={() => setTab("properties")}>
            <Building2 className="h-4 w-4" />Properties {properties.data ? `(${properties.data.length})` : ""}
          </Button>
          <Button size="sm" variant={tab === "bookings" ? "default" : "outline"} onClick={() => setTab("bookings")}>
            <CalendarIcon className="h-4 w-4" />Bookings {bookings.data ? `(${bookings.data.length})` : ""}
          </Button>
        </div>

        {tab === "properties" && (
          <>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button size="sm" variant={onlyVerified ? "default" : "outline"} onClick={() => setOnlyVerified(true)}>Verified only</Button>
              <Button size="sm" variant={!onlyVerified ? "default" : "outline"} onClick={() => setOnlyVerified(false)}>All listings</Button>
            </div>

            <div className="mt-4 space-y-3">
              {properties.isLoading && <div className="h-24 rounded-lg border border-border bg-card animate-pulse" />}
              {properties.data?.length === 0 && (
                <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No listings match this filter yet.</CardContent></Card>
              )}
              {properties.data?.map((p) => {
                const estate = p.estates as { name: string; county: string } | null;
                const l = p.landlords as { business_name: string | null; payout_phone: string | null; verified: boolean } | null;
                return (
                  <Card key={p.id}><CardContent className="p-4 flex flex-wrap items-start gap-4">
                    <div className="flex-1 min-w-[220px]">
                      <div className="font-semibold">{p.title}</div>
                      <div className="mt-1 text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{estate?.name ?? "—"}{estate?.county ? `, ${estate.county}` : ""}</span>
                        <span className="font-mono">{p.house_code}</span>
                        {p.house_number && <span>House {p.house_number}</span>}
                        <span>{HOUSE_TYPE_LABELS[p.house_type] ?? p.house_type}</span>
                        <span>{p.bedrooms} bd · {p.bathrooms} ba</span>
                      </div>
                      <div className="mt-2 text-sm">{formatKES(p.rent_kes)}/mo · deposit {formatKES(p.deposit_kes)}</div>
                    </div>

                    <div className="min-w-[200px] text-xs">
                      <div className="font-semibold text-foreground flex items-center gap-1"><User className="h-3 w-3" />Landlord</div>
                      <div className="mt-1 text-muted-foreground">{l?.business_name || p.owner?.full_name || "—"}</div>
                      {p.owner?.full_name && l?.business_name && <div className="text-muted-foreground">{p.owner.full_name}</div>}
                      <div className="text-muted-foreground inline-flex items-center gap-1"><Phone className="h-3 w-3" />{l?.payout_phone || p.owner?.phone || "No phone"}</div>
                      {l?.verified && <div className="mt-1"><Badge variant="secondary">Verified landlord</Badge></div>}
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <div className="flex gap-2">
                        <Badge variant="outline" className="capitalize">{p.status.replace("_", " ")}</Badge>
                        <Badge variant={p.verification_status === "verified" ? "default" : "outline"} className="capitalize">{p.verification_status}</Badge>
                      </div>
                      <Button asChild size="sm" variant="outline"><Link to="/property/$id" params={{ id: p.id }}><Eye className="h-4 w-4" />View</Link></Button>
                    </div>
                  </CardContent></Card>
                );
              })}
            </div>
          </>
        )}

        {tab === "bookings" && (
          <div className="mt-6 space-y-3">
            {bookings.isLoading && <div className="h-24 rounded-lg border border-border bg-card animate-pulse" />}
            {bookings.data?.length === 0 && (
              <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">No viewing requests yet.</CardContent></Card>
            )}
            {bookings.data?.map((b) => {
              const prop = b.properties as { id: string; title: string; house_code: string; rent_kes: number } | null;
              return (
                <Card key={b.id}><CardContent className="p-4 flex flex-wrap items-start gap-4">
                  <div className="flex-1 min-w-[220px]">
                    <div className="font-semibold">{prop?.title ?? "Listing removed"}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      <span className="font-mono">{prop?.house_code}</span>{prop ? ` · ${formatKES(prop.rent_kes)}/mo` : ""}
                    </div>
                    {b.message && <div className="mt-2 text-sm text-muted-foreground italic">“{b.message}”</div>}
                    <div className="mt-2 text-xs text-muted-foreground">
                      Requested {new Date(b.created_at).toLocaleString("en-KE")}
                      {b.scheduled_at ? ` · scheduled ${new Date(b.scheduled_at).toLocaleString("en-KE")}` : ""}
                    </div>
                  </div>

                  <div className="min-w-[180px] text-xs">
                    <div className="font-semibold text-foreground flex items-center gap-1"><User className="h-3 w-3" />Requester</div>
                    <div className="mt-1 text-muted-foreground">{b.requester?.full_name || "—"}</div>
                    <div className="text-muted-foreground inline-flex items-center gap-1"><Phone className="h-3 w-3" />{b.contact_phone}</div>
                  </div>

                  <div className="min-w-[180px] text-xs">
                    <div className="font-semibold text-foreground flex items-center gap-1"><Building2 className="h-3 w-3" />Landlord</div>
                    <div className="mt-1 text-muted-foreground">{b.landlord?.business_name || b.landlord?.owner?.full_name || "—"}</div>
                    <div className="text-muted-foreground inline-flex items-center gap-1"><Phone className="h-3 w-3" />{b.landlord?.payout_phone || b.landlord?.owner?.phone || "No phone"}</div>
                  </div>

                  <Badge variant="outline" className="capitalize">{b.status.replace("_", " ")}</Badge>
                </CardContent></Card>
              );
            })}
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}
