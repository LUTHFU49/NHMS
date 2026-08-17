import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Calendar, MapPin, Heart, Bookmark, MessageCircle, Bell, Search, ArrowRight, Trash2, BellRing, BellOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { formatKES } from "@/lib/nhhms-utils";

export const Route = createFileRoute("/_authenticated/dashboard/hunter")({
  head: () => ({ meta: [{ title: "House Hunter — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: HunterDash,
});

function HunterDash() {
  const { user, hasRole } = useAuth();
  const qc = useQueryClient();

  const enrollment = useMutation({
    mutationFn: async () => {
      const { error: e1 } = await supabase.from("house_hunters").insert({ user_id: user!.id });
      if (e1 && e1.code !== "23505" && !e1.message.toLowerCase().includes("duplicate")) throw e1;
      const { error: e2 } = await supabase.from("user_roles").insert({ user_id: user!.id, role: "house_hunter" });
      if (e2 && e2.code !== "23505" && !e2.message.toLowerCase().includes("duplicate")) throw e2;
    },
    onSuccess: () => { toast.success("You're enrolled as a house hunter."); qc.invalidateQueries(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const bookings = useQuery({
    enabled: !!user && hasRole("house_hunter"),
    queryKey: ["hunter-bookings", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, status, scheduled_at, contact_phone, message, created_at, properties(id, title, rent_kes, estates(name))")
        .eq("requester_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const favoritesQ = useQuery({
    enabled: !!user,
    queryKey: ["hunter-favorites-count", user?.id],
    queryFn: async () => {
      const { count, error } = await supabase.from("favorites").select("id", { count: "exact", head: true }).eq("user_id", user!.id);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const savedQ = useQuery({
    enabled: !!user,
    queryKey: ["hunter-saved-searches-count", user?.id],
    queryFn: async () => {
      const { count, error } = await supabase.from("saved_searches").select("id", { count: "exact", head: true }).eq("user_id", user!.id);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const unreadQ = useQuery({
    enabled: !!user,
    queryKey: ["hunter-unread-notifications", user?.id],
    queryFn: async () => {
      const { count, error } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user!.id).is("read_at", null);
      if (error) throw error;
      return count ?? 0;
    },
  });

  const savedSearchesQ = useQuery({
    enabled: !!user && hasRole("house_hunter"),
    queryKey: ["hunter-saved-searches", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("saved_searches")
        .select("id, name, criteria, alerts_enabled, last_alerted_at, created_at")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const toggleAlert = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase.from("saved_searches").update({ alerts_enabled: enabled }).eq("id", id).eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["hunter-saved-searches", user?.id] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteSearch = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("saved_searches").delete().eq("id", id).eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Saved search removed."); qc.invalidateQueries({ queryKey: ["hunter-saved-searches", user?.id] }); qc.invalidateQueries({ queryKey: ["hunter-saved-searches-count", user?.id] }); },
    onError: (e: Error) => toast.error(e.message),
  });


  if (!hasRole("house_hunter")) {
    return (
      <div className="min-h-screen"><SiteHeader />
      <div className="max-w-lg mx-auto py-16 px-4">
        <h1 className="text-2xl font-semibold">Become a house hunter</h1>
        <p className="mt-2 text-sm text-muted-foreground">House hunters help clients find suitable properties across Nyeri County and earn commission on successful lets. Enroll to get assignments.</p>
        <Button className="mt-6" onClick={() => enrollment.mutate()} disabled={enrollment.isPending}>{enrollment.isPending ? "Enrolling…" : "Enroll as house hunter"}</Button>
      </div><SiteFooter /></div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        <div className="rounded-[28px] bg-gradient-to-br from-primary/10 via-background to-accent/10 border border-border/60 p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">House hunter workspace</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight">Your home search, organized.</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">Keep track of viewings, saved homes and alerts while you search Nyeri.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild><Link to="/browse"><Search className="h-4 w-4" /> Browse homes</Link></Button>
            <Button asChild variant="outline"><Link to="/favorites"><Heart className="h-4 w-4" /> Saved homes</Link></Button>
            <Button asChild variant="outline"><Link to="/messages"><MessageCircle className="h-4 w-4" /> Messages</Link></Button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            [Calendar, "Bookings", bookings.data?.length ?? 0, "Viewing requests"],
            [Heart, "Saved homes", favoritesQ.data ?? 0, "Favorites"],
            [Bookmark, "Saved searches", savedQ.data ?? 0, "Active searches"],
            [Bell, "Alerts", unreadQ.data ?? 0, "Unread notifications"],
          ].map(([Icon, label, value, hint]) => {
            const I = Icon as typeof Calendar;
            return <Card key={label as string} className="border-border/60 bg-card/70"><CardContent className="p-4 sm:p-5"><div className="flex items-center justify-between"><div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary"><I className="h-4 w-4" /></div><span className="text-2xl font-semibold">{value as number}</span></div><div className="mt-3 font-medium">{label as string}</div><div className="text-xs text-muted-foreground">{hint as string}</div></CardContent></Card>;
          })}
        </div>

        <div className="mt-10 flex items-center justify-between gap-3">
          <div><h2 className="text-2xl font-semibold tracking-tight">Smart property alerts</h2><p className="mt-1 text-sm text-muted-foreground">Get notified when a newly verified home matches one of your saved searches.</p></div>
          <Button asChild variant="outline"><Link to="/browse"><Search className="h-4 w-4" /> Create search</Link></Button>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {savedSearchesQ.isLoading ? (
            Array.from({ length: 2 }).map((_, i) => <Card key={i} className="animate-pulse"><CardContent className="h-28" /></Card>)
          ) : savedSearchesQ.data && savedSearchesQ.data.length > 0 ? savedSearchesQ.data.map((s) => {
            const criteria = (s.criteria ?? {}) as Record<string, unknown>;
            const summary = [
              criteria.estate ? String(criteria.estate).replaceAll("-", " ") : null,
              criteria.br != null ? `${criteria.br}+ beds` : null,
              criteria.min != null || criteria.max != null ? `${criteria.min ?? 0}–${criteria.max ?? "∞"} KES` : null,
              criteria.type ? String(criteria.type).replaceAll("_", " ") : null,
            ].filter(Boolean).join(" · ");
            const browseParams = Object.fromEntries(Object.entries(criteria).filter(([k]) => ["q","estate","min","max","type","br","parking","internet"].includes(k)));
            return (
              <Card key={s.id} className="border-border/60 bg-card/70 overflow-hidden">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2"><div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary"><Bookmark className="h-4 w-4" /></div><div><div className="font-semibold truncate">{s.name}</div><div className="text-xs text-muted-foreground">{summary || "Custom property search"}</div></div></div>
                    </div>
                    <Switch checked={s.alerts_enabled} onCheckedChange={(enabled) => toggleAlert.mutate({ id: s.id, enabled })} aria-label={`Toggle alerts for ${s.name}`} />
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">{s.alerts_enabled ? <BellRing className="h-3.5 w-3.5 text-primary" /> : <BellOff className="h-3.5 w-3.5" />}{s.alerts_enabled ? "Alerts on" : "Alerts paused"}{s.last_alerted_at ? ` · Last alert ${new Date(s.last_alerted_at).toLocaleDateString()}` : ""}</span>
                    <div className="flex items-center gap-1">
                      <Button asChild size="sm" variant="ghost"><Link to="/browse" search={browseParams as never}>Open</Link></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteSearch.mutate(s.id)} aria-label={`Delete ${s.name}`}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          }) : (
            <Card className="md:col-span-2"><CardContent className="py-12 text-center"><Bookmark className="mx-auto h-8 w-8 text-muted-foreground/50" /><p className="mt-3 font-medium">No saved searches yet</p><p className="mt-1 text-sm text-muted-foreground">Save a search from Browse and NHHMS will watch for matching verified homes.</p><Button asChild className="mt-4"><Link to="/browse"><Search className="h-4 w-4" /> Browse homes</Link></Button></CardContent></Card>
          )}
        </div>

        <div className="mt-10 flex items-center justify-between gap-3">
          <div><h2 className="text-2xl font-semibold tracking-tight">Recent viewings</h2><p className="mt-1 text-sm text-muted-foreground">Your latest property requests and appointments.</p></div>
          <Button asChild variant="ghost"><Link to="/dashboard/bookings">View all <ArrowRight className="h-4 w-4" /></Link></Button>
        </div>

        <div className="mt-4 space-y-3">
          {bookings.data && bookings.data.length > 0 ? bookings.data.map((b) => {
            const p = b.properties as { id: string; title: string; rent_kes: number; estates: { name: string } | null } | null;
            return (
              <Card key={b.id}><CardContent className="p-4 flex items-center gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="font-semibold">{p?.title}</div>
                  <div className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{p?.estates?.name}</span>
                    <span>{formatKES(p?.rent_kes ?? 0)}/mo</span>
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{b.scheduled_at ? new Date(b.scheduled_at).toLocaleString() : "Flexible"}</span>
                  </div>
                </div>
                <Badge variant="outline" className="capitalize">{b.status.replace("_", " ")}</Badge>
                <Button asChild size="sm" variant="outline"><Link to="/property/$id" params={{ id: p!.id }}>View</Link></Button>
              </CardContent></Card>
            );
          }) : (
            <Card><CardContent className="py-16 text-center text-muted-foreground">No assignments yet. Bookings routed to you will appear here.</CardContent></Card>
          )}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
