import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, CreditCard, Star, Users, CalendarDays, ShieldCheck, ArrowRight, RefreshCw } from "lucide-react";
import { formatKES } from "@/lib/nhhms-utils";

export const Route = createFileRoute("/_authenticated/dashboard/operations")({
  head: () => ({ meta: [{ title: "Operations — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: OperationsPage,
});

const db = supabase as any;

function OperationsPage() {
  const { isAdmin, loading } = useAuth();

  const overview = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["admin-operations-overview"],
    queryFn: async () => {
      const [users, bookings, reviews, completedPayments, pendingPayments] = await Promise.all([
        db.from("profiles").select("id", { count: "exact", head: true }),
        db.from("bookings").select("id", { count: "exact", head: true }),
        db.from("property_reviews").select("id", { count: "exact", head: true }),
        db.from("payments").select("amount_kes", { count: "exact" }).eq("status", "completed"),
        db.from("payments").select("id", { count: "exact", head: true }).eq("status", "pending"),
      ]);
      if (users.error) throw users.error;
      if (bookings.error) throw bookings.error;
      if (reviews.error) throw reviews.error;
      if (completedPayments.error) throw completedPayments.error;
      if (pendingPayments.error) throw pendingPayments.error;

      const revenue = (completedPayments.data ?? []).reduce((sum: number, p: { amount_kes: number }) => sum + Number(p.amount_kes || 0), 0);
      return {
        users: users.count ?? 0,
        bookings: bookings.count ?? 0,
        reviews: reviews.count ?? 0,
        revenue,
        pendingPayments: pendingPayments.count ?? 0,
      };
    },
  });

  const payments = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["admin-operations-payments"],
    queryFn: async () => {
      const { data, error } = await db
        .from("payments")
        .select("id, amount_kes, status, method, phone, receipt_number, provider_ref, created_at, booking_id")
        .order("created_at", { ascending: false })
        .limit(12);
      if (error) throw error;
      return data ?? [];
    },
  });

  const reviews = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["admin-operations-reviews"],
    queryFn: async () => {
      const { data, error } = await db
        .from("property_reviews")
        .select("id, property_id, reviewer_id, rating, comment, created_at")
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data ?? [];
    },
  });

  const bookings = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["admin-operations-bookings"],
    queryFn: async () => {
      const { data, error } = await db
        .from("bookings")
        .select("id, property_id, requester_id, scheduled_at, status, created_at")
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data ?? [];
    },
  });

  if (loading) return <div className="min-h-screen"><SiteHeader /><div className="mx-auto max-w-7xl p-10">Loading operations…</div></div>;

  if (!isAdmin()) {
    return <div className="min-h-screen"><SiteHeader /><div className="mx-auto max-w-lg px-4 py-20 text-center"><h1 className="text-2xl font-semibold">Admin access required</h1><p className="mt-2 text-sm text-muted-foreground">This workspace is restricted to NHHMS administrators.</p></div><SiteFooter /></div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground"><Activity className="h-3.5 w-3.5 text-primary" />Live operations center</div>
            <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">Platform operations</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">Monitor payments, bookings, reviews and platform activity from one control center.</p>
          </div>
          <Button variant="outline" onClick={() => { overview.refetch(); payments.refetch(); reviews.refetch(); bookings.refetch(); }}><RefreshCw className="h-4 w-4" />Refresh</Button>
        </div>

        <div className="mt-8 grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <Metric icon={Users} label="Users" value={overview.data?.users ?? "—"} />
          <Metric icon={CalendarDays} label="Bookings" value={overview.data?.bookings ?? "—"} />
          <Metric icon={Star} label="Reviews" value={overview.data?.reviews ?? "—"} />
          <Metric icon={CreditCard} label="Completed payments" value={overview.data ? formatKES(overview.data.revenue) : "—"} />
          <Metric icon={Activity} label="Pending payments" value={overview.data?.pendingPayments ?? "—"} />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b px-5 py-4">
                <div><h2 className="font-semibold">Payment activity</h2><p className="text-xs text-muted-foreground mt-1">Latest M-Pesa and payment records.</p></div>
                <CreditCard className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="divide-y">
                {(payments.data ?? []).map((p: any) => (
                  <div key={p.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 min-w-0"><div className="font-medium">{formatKES(Number(p.amount_kes || 0))}</div><div className="text-xs text-muted-foreground">{p.method || "M-Pesa"} · {p.phone || "No phone"} · {new Date(p.created_at).toLocaleString()}</div></div>
                    <Badge variant={p.status === "completed" ? "default" : "outline"} className="capitalize w-fit">{String(p.status).replace("_", " ")}</Badge>
                    {p.receipt_number && <span className="text-xs font-mono text-muted-foreground">{p.receipt_number}</span>}
                  </div>
                ))}
                {!payments.isLoading && !(payments.data ?? []).length && <Empty text="No payment activity yet." />}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between"><div><h2 className="font-semibold">Quick controls</h2><p className="text-xs text-muted-foreground mt-1">Jump to operational areas.</p></div><ShieldCheck className="h-5 w-5 text-primary" /></div>
              <div className="mt-5 space-y-2">
                <Button asChild variant="outline" className="w-full justify-between"><Link to="/dashboard/admin">Verification center <ArrowRight className="h-4 w-4" /></Link></Button>
                <Button asChild variant="outline" className="w-full justify-between"><Link to="/dashboard/properties">Properties & bookings <ArrowRight className="h-4 w-4" /></Link></Button>
                <Button asChild variant="outline" className="w-full justify-between"><Link to="/dashboard/reports">Analytics & reports <ArrowRight className="h-4 w-4" /></Link></Button>
                <Button asChild variant="outline" className="w-full justify-between"><Link to="/dashboard/audit">Audit log <ArrowRight className="h-4 w-4" /></Link></Button>
              </div>
              <div className="mt-5 rounded-2xl bg-muted/50 p-4 text-xs text-muted-foreground">Operational actions should remain auditable. This center focuses on monitoring and routes privileged changes through the existing admin workflows.</div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <ActivityList title="Recent reviews" icon={Star} items={reviews.data ?? []} type="reviews" loading={reviews.isLoading} />
          <ActivityList title="Recent bookings" icon={CalendarDays} items={bookings.data ?? []} type="bookings" loading={bookings.isLoading} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: any; label: string; value: ReactNode }) {
  return <Card><CardContent className="p-4 sm:p-5"><Icon className="h-5 w-5 text-primary" /><div className="mt-3 text-2xl font-semibold tracking-tight">{value}</div><div className="text-xs text-muted-foreground mt-1">{label}</div></CardContent></Card>;
}

function ActivityList({ title, icon: Icon, items, type, loading }: { title: string; icon: any; items: any[]; type: "reviews" | "bookings"; loading: boolean }) {
  return <Card><CardContent className="p-0"><div className="border-b px-5 py-4 flex items-center gap-2"><Icon className="h-4 w-4 text-primary" /><div><h2 className="font-semibold">{title}</h2><p className="text-xs text-muted-foreground">Latest platform activity</p></div></div><div className="divide-y">
    {items.map((x) => type === "reviews" ? (
      <div key={x.id} className="px-5 py-4"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-1" aria-label={`${x.rating} out of 5 stars`}>{[1,2,3,4,5].map(n => <Star key={n} className={`h-3.5 w-3.5 ${n <= x.rating ? "fill-current text-primary" : "text-muted-foreground/30"}`} />)}</div><span className="text-xs text-muted-foreground">{new Date(x.created_at).toLocaleDateString()}</span></div><p className="mt-2 text-sm line-clamp-2">{x.comment || "No written comment."}</p><div className="mt-2 text-[11px] text-muted-foreground font-mono truncate">Property {x.property_id}</div></div>
    ) : (
      <div key={x.id} className="px-5 py-4"><div className="flex items-center justify-between gap-3"><span className="font-medium capitalize">{String(x.status).replace("_", " ")}</span><Badge variant="outline">{x.scheduled_at ? new Date(x.scheduled_at).toLocaleString() : "No schedule"}</Badge></div><div className="mt-2 text-xs text-muted-foreground font-mono truncate">Property {x.property_id} · Requester {x.requester_id || "—"}</div></div>
    ))}
    {!loading && !items.length && <Empty text={`No ${type} activity yet.`} />}
    {loading && <div className="px-5 py-8 text-sm text-muted-foreground">Loading activity…</div>}
  </div></CardContent></Card>;
}

function Empty({ text }: { text: string }) {
  return <div className="px-5 py-10 text-center text-sm text-muted-foreground">{text}</div>;
}
