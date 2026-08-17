import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollText } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/audit")({
  head: () => ({ meta: [{ title: "Audit log — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: AuditPage,
});

function AuditPage() {
  const { isAdmin, loading } = useAuth();

  const { data, isLoading } = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["audit-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_logs")
        .select("id, action, entity_type, entity_id, actor_id, ip_address, created_at")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  if (loading) return <div className="min-h-screen"><SiteHeader /><div className="p-10">Loading…</div></div>;
  if (!isAdmin()) {
    return (
      <div className="min-h-screen"><SiteHeader />
        <div className="max-w-lg mx-auto py-20 px-4 text-center">
          <h1 className="text-2xl font-semibold">Admin access required</h1>
          <p className="mt-2 text-sm text-muted-foreground">Only Super Admins and Regional Admins can view audit logs.</p>
        </div><SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        <div className="flex items-center gap-2">
          <ScrollText className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-semibold tracking-tight">Audit log</h1>
        </div>
        <p className="mt-1 text-muted-foreground">Last 200 system events for compliance review.</p>

        <div className="mt-8 space-y-2">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-14 rounded-md border border-border bg-card animate-pulse" />)
          ) : data && data.length > 0 ? data.map((l) => (
            <Card key={l.id}>
              <CardContent className="p-3 flex items-center gap-3 flex-wrap text-sm">
                <span className="text-xs text-muted-foreground font-mono w-40 shrink-0">{new Date(l.created_at).toLocaleString()}</span>
                <Badge variant="outline" className="capitalize">{l.action.replace(/_/g, " ")}</Badge>
                {l.entity_type && <span className="text-muted-foreground">on <span className="font-medium text-foreground">{l.entity_type}</span></span>}
                {l.entity_id && <span className="font-mono text-xs text-muted-foreground truncate">{l.entity_id}</span>}
                {l.actor_id && <span className="text-xs text-muted-foreground ml-auto font-mono">by {l.actor_id.slice(0, 8)}…</span>}
              </CardContent>
            </Card>
          )) : (
            <Card><CardContent className="py-16 text-center text-muted-foreground text-sm">No audit events yet.</CardContent></Card>
          )}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
