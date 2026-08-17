import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart3, TrendingUp, Home, MapPin } from "lucide-react";
import { formatKES, HOUSE_TYPE_LABELS } from "@/lib/nhhms-utils";

export const Route = createFileRoute("/_authenticated/dashboard/reports")({
  head: () => ({ meta: [{ title: "Reports — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const { isAdmin, loading } = useAuth();

  const { data, isLoading } = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["admin-reports"],
    queryFn: async () => {
      const [props, byEstate, byType] = await Promise.all([
        supabase.from("properties").select("rent_kes, verification_status, status").is("deleted_at", null),
        supabase.from("properties").select("estate_id, estates(name)").eq("verification_status", "verified"),
        supabase.from("properties").select("house_type").eq("verification_status", "verified"),
      ]);
      if (props.error) throw props.error;
      if (byEstate.error) throw byEstate.error;
      if (byType.error) throw byType.error;

      const rents = (props.data ?? []).map((r) => Number(r.rent_kes) || 0).filter((n) => n > 0);
      const avg = rents.length ? rents.reduce((a, b) => a + b, 0) / rents.length : 0;
      const median = rents.length ? [...rents].sort((a, b) => a - b)[Math.floor(rents.length / 2)] : 0;

      const estateMap = new Map<string, number>();
      for (const r of byEstate.data ?? []) {
        const name = (r.estates as { name: string } | null)?.name ?? "Unknown";
        estateMap.set(name, (estateMap.get(name) ?? 0) + 1);
      }
      const typeMap = new Map<string, number>();
      for (const r of byType.data ?? []) typeMap.set(r.house_type, (typeMap.get(r.house_type) ?? 0) + 1);

      return {
        total: props.data?.length ?? 0,
        verified: (props.data ?? []).filter((p) => p.verification_status === "verified").length,
        available: (props.data ?? []).filter((p) => p.status === "available").length,
        avgRent: avg,
        medianRent: median,
        byEstate: Array.from(estateMap.entries()).sort((a, b) => b[1] - a[1]),
        byType: Array.from(typeMap.entries()).sort((a, b) => b[1] - a[1]),
      };
    },
  });

  if (loading) return <div className="min-h-screen"><SiteHeader /><div className="p-10">Loading…</div></div>;
  if (!isAdmin()) {
    return (
      <div className="min-h-screen"><SiteHeader />
        <div className="max-w-lg mx-auto py-20 px-4 text-center">
          <h1 className="text-2xl font-semibold">Admin access required</h1>
        </div><SiteFooter />
      </div>
    );
  }

  const maxEstate = data?.byEstate[0]?.[1] ?? 1;
  const maxType = data?.byType[0]?.[1] ?? 1;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-semibold tracking-tight">Reports</h1>
        </div>
        <p className="mt-1 text-muted-foreground">County-wide market snapshot for Nyeri rentals.</p>

        {isLoading ? (
          <div className="mt-8 h-40 rounded-lg border border-border bg-card animate-pulse" />
        ) : data && (
          <>
            <div className="mt-8 grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Stat icon={Home} label="Total properties" value={data.total} />
              <Stat icon={TrendingUp} label="Verified" value={data.verified} />
              <Stat icon={Home} label="Available now" value={data.available} />
              <Stat icon={TrendingUp} label="Median rent" value={formatKES(data.medianRent)} />
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <Card><CardContent className="p-5">
                <div className="flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-primary" />Verified listings by estate</div>
                <div className="mt-4 space-y-2">
                  {data.byEstate.length === 0 && <div className="text-sm text-muted-foreground">No data yet.</div>}
                  {data.byEstate.map(([name, count]) => (
                    <div key={name}>
                      <div className="flex justify-between text-xs mb-1"><span>{name}</span><span className="text-muted-foreground">{count}</span></div>
                      <div className="h-2 bg-muted rounded overflow-hidden"><div className="h-full bg-primary" style={{ width: `${(count / maxEstate) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
              </CardContent></Card>

              <Card><CardContent className="p-5">
                <div className="flex items-center gap-2 font-semibold"><Home className="h-4 w-4 text-primary" />By house type</div>
                <div className="mt-4 space-y-2">
                  {data.byType.length === 0 && <div className="text-sm text-muted-foreground">No data yet.</div>}
                  {data.byType.map(([type, count]) => (
                    <div key={type}>
                      <div className="flex justify-between text-xs mb-1"><span>{HOUSE_TYPE_LABELS[type] ?? type}</span><span className="text-muted-foreground">{count}</span></div>
                      <div className="h-2 bg-muted rounded overflow-hidden"><div className="h-full bg-accent" style={{ width: `${(count / maxType) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
              </CardContent></Card>
            </div>

            <Card className="mt-6"><CardContent className="p-5 text-sm text-muted-foreground">
              <strong className="text-foreground">Average rent:</strong> {formatKES(data.avgRent)}/mo across verified listings.
            </CardContent></Card>
          </>
        )}
      </div>
      <SiteFooter />
    </div>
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
