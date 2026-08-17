import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, MapPin, Smartphone, Clock3, CheckCircle2, XCircle, CircleDot, ArrowRight, RefreshCw } from "lucide-react";
import { formatKES } from "@/lib/nhhms-utils";
import { useEffect, type ReactNode } from "react";

export const Route = createFileRoute("/_authenticated/dashboard/bookings")({
  head: () => ({ meta: [{ title: "My bookings — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: BookingsPage,
});

type Booking = {
  id: string;
  status: string;
  scheduled_at: string | null;
  contact_phone: string;
  message: string | null;
  created_at: string;
  properties: { id: string; title: string; rent_kes: number; cover_image_url: string | null; landlord_id: string; estates: { name: string } | null } | null;
};

function BookingsPage() {
  const { user } = useAuth();
  const queryKey = ["my-bookings", user?.id];
  const { data = [], isLoading, isError, refetch, isFetching } = useQuery<Booking[]>({
    enabled: !!user,
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, status, scheduled_at, contact_phone, message, created_at, properties(id, title, rent_kes, cover_image_url, landlord_id, estates(name))")
        .eq("requester_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Booking[];
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`my-bookings-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings", filter: `requester_id=eq.${user.id}` }, () => {
        void refetch();
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user?.id, refetch]);

  const upcoming = data.filter((b) => b.status === "approved" && b.scheduled_at && new Date(b.scheduled_at) >= new Date()).length;
  const pending = data.filter((b) => b.status === "requested").length;
  const completed = data.filter((b) => b.status === "completed").length;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
        <section className="rounded-[28px] border border-border/60 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Viewing centre</div>
              <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight">My bookings</h1>
              <p className="mt-2 max-w-2xl text-muted-foreground">Track requests, confirmed viewing times and completed visits in one place.</p>
            </div>
            <Button asChild>
              <Link to="/browse">Find another home <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
          <div className="mt-7 grid grid-cols-2 md:grid-cols-4 gap-3">
            <MiniStat label="Total requests" value={data.length} />
            <MiniStat label="Awaiting response" value={pending} />
            <MiniStat label="Upcoming" value={upcoming} />
            <MiniStat label="Completed" value={completed} />
          </div>
        </section>

        <div className="mt-8 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Your viewing requests</h2>
            <p className="text-sm text-muted-foreground">Updates appear automatically when the landlord responds.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>

        <div className="mt-5 space-y-4">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-44 rounded-[24px] border border-border bg-card animate-pulse" />)
          ) : isError ? (
            <Card><CardContent className="py-14 text-center">
              <XCircle className="mx-auto h-9 w-9 text-destructive" />
              <p className="mt-3 font-medium">We couldn't load your bookings.</p>
              <p className="mt-1 text-sm text-muted-foreground">Please try again.</p>
              <Button className="mt-4" onClick={() => refetch()}>Try again</Button>
            </CardContent></Card>
          ) : data.length > 0 ? data.map((b) => <BookingCard key={b.id} booking={b} />) : (
            <Card><CardContent className="py-16 text-center">
              <CalendarIcon className="mx-auto h-10 w-10 text-muted-foreground/50" />
              <h3 className="mt-4 font-semibold">No viewing requests yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">Find a home you like and request a viewing directly from its property page.</p>
              <Button asChild className="mt-5"><Link to="/browse">Browse verified homes</Link></Button>
            </CardContent></Card>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return <div className="rounded-2xl border border-border/60 bg-background/70 p-4">
    <div className="text-2xl font-semibold tracking-tight">{value}</div>
    <div className="mt-1 text-xs text-muted-foreground">{label}</div>
  </div>;
}

function BookingCard({ booking: b }: { booking: Booking }) {
  const p = b.properties;
  return (
    <Card className="overflow-hidden rounded-[24px] border-border/70 transition-shadow hover:shadow-lg">
      <CardContent className="p-0">
        <div className="flex flex-col md:flex-row">
          <div className="relative h-48 md:h-auto md:w-64 shrink-0 bg-muted">
            {p?.cover_image_url ? <img src={p.cover_image_url} alt={p.title} className="h-full w-full object-cover" loading="lazy" /> : <div className="grid h-full place-items-center text-muted-foreground">No image</div>}
            <div className="absolute left-3 top-3"><StatusBadge status={b.status} /></div>
          </div>
          <div className="min-w-0 flex-1 p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <Link to="/property/$id" params={{ id: p?.id ?? "" }} className="text-lg font-semibold hover:text-primary transition-colors">{p?.title ?? "Property"}</Link>
                <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{p?.estates?.name ?? "Nyeri"}</div>
              </div>
              <div className="text-sm font-semibold text-primary">{formatKES(p?.rent_kes ?? 0)}<span className="font-normal text-muted-foreground">/mo</span></div>
            </div>

            <div className="mt-5 grid sm:grid-cols-2 gap-3">
              <Info label="Viewing time" value={b.scheduled_at ? new Date(b.scheduled_at).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" }) : "Flexible"} icon={<Clock3 className="h-4 w-4" />} />
              <Info label="Requested" value={new Date(b.created_at).toLocaleDateString("en-KE", { dateStyle: "medium" })} icon={<CalendarIcon className="h-4 w-4" />} />
            </div>

            <div className="mt-5">
              <BookingTimeline status={b.status} />
            </div>

            {b.message && <p className="mt-4 rounded-xl bg-muted/50 px-3 py-2 text-sm text-muted-foreground">“{b.message}”</p>}

            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline"><Link to="/property/$id" params={{ id: p?.id ?? "" }}>View property</Link></Button>{p?.landlord_id && <Button asChild size="sm" variant="outline"><a href={`/messages?with=${p.landlord_id}&property=${p.id}`}>Message landlord</a></Button>}
              {(b.status === "requested" || b.status === "approved") && (
                <Button asChild size="sm"><Link to="/pay/$bookingId" params={{ bookingId: b.id }}><Smartphone className="h-3.5 w-3.5" />Pay deposit</Link></Button>
              )}
              {b.status === "approved" && b.scheduled_at && <Badge variant="secondary" className="h-9 px-3"><CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-success" />Confirmed</Badge>}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Info({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return <div className="rounded-xl border border-border/60 p-3">
    <div className="flex items-center gap-2 text-xs text-muted-foreground">{icon}{label}</div>
    <div className="mt-1 text-sm font-medium">{value}</div>
  </div>;
}

function BookingTimeline({ status }: { status: string }) {
  const steps = [
    { key: "requested", label: "Requested" },
    { key: "approved", label: "Approved" },
    { key: "completed", label: "Completed" },
  ];
  const cancelled = status === "cancelled" || status === "no_show";
  const current = status === "requested" ? 0 : status === "approved" ? 1 : status === "completed" ? 2 : -1;
  return <div className="flex items-center gap-1 sm:gap-2">
    {steps.map((step, i) => {
      const active = i <= current && !cancelled;
      return <div key={step.key} className="flex min-w-0 flex-1 items-center gap-1.5">
        <div className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted text-muted-foreground"}`}>
          {active ? <CheckCircle2 className="h-3.5 w-3.5" /> : <CircleDot className="h-3.5 w-3.5" />}
        </div>
        <span className={`truncate text-xs ${active ? "font-medium text-foreground" : "text-muted-foreground"}`}>{step.label}</span>
        {i < steps.length - 1 && <div className={`hidden sm:block h-px flex-1 ${i < current && !cancelled ? "bg-primary" : "bg-border"}`} />}
      </div>;
    })}
    {cancelled && <Badge variant="destructive"><XCircle className="mr-1 h-3 w-3" />{status === "no_show" ? "No show" : "Cancelled"}</Badge>}
  </div>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    requested: "bg-warning/15 text-warning-foreground",
    approved: "bg-success/15 text-success",
    cancelled: "bg-destructive/10 text-destructive",
    completed: "bg-primary-soft text-primary",
    no_show: "bg-muted text-muted-foreground",
  };
  return <Badge className={`${map[status] ?? "bg-muted"} border-0 capitalize`}>{status.replace("_", " ")}</Badge>;
}
