import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { z } from "zod";
import { Home as HomeIcon, SlidersHorizontal, ShieldCheck, Search, X, ArrowUpDown, Grid2X2, List, BookmarkPlus, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell, Container, PropertyCard, EmptyState } from "@/components/nhhms/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { HOUSE_TYPE_LABELS } from "@/lib/nhhms-utils";
import { useAuth } from "@/hooks/use-auth";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

const searchSchema = z.object({
  q: z.string().optional(),
  estate: z.string().optional(),
  min: z.coerce.number().optional(),
  max: z.coerce.number().optional(),
  type: z.string().optional(),
  br: z.coerce.number().optional(),
  parking: z.coerce.boolean().optional(),
  internet: z.coerce.boolean().optional(),
  sort: z.enum(["newest", "price-low", "price-high"]).optional(),
});

export const Route = createFileRoute("/browse")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Browse verified rentals — NHHMS" },
      { name: "description", content: "Search verified rental houses across Nyeri County by estate, rent, bedrooms, amenities and more." },
      { property: "og:title", content: "Browse verified rentals — NHHMS" },
      { property: "og:description", content: "Search verified rental houses across Nyeri County by estate, rent, bedrooms, amenities and more." },
    ],
  }),
  component: BrowsePage,
});

function BrowsePage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/browse" });
  const [filters, setFilters] = useState(search);
  const [view, setView] = useState<"grid" | "list">("grid");
  const { user } = useAuth();

  const { data: estates } = useQuery({
    queryKey: ["estates-list"],
    queryFn: async () => (await supabase.from("estates").select("id, name, slug").eq("is_active", true).order("name")).data ?? [],
  });

  const { data: properties, isLoading, error } = useQuery({
    queryKey: ["browse", search],
    queryFn: async () => {
      let q = supabase
        .from("properties")
        .select("id, title, rent_kes, bedrooms, bathrooms, house_type, cover_image_url, has_parking, has_internet, status, verification_status, created_at, estates!inner(name, slug)")
        .eq("verification_status", "verified")
        .eq("status", "available")
        .limit(48);

      if (search.q?.trim()) {
        const term = search.q.trim().replace(/[,%]/g, " ");
        q = q.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
      }
      if (search.min) q = q.gte("rent_kes", search.min);
      if (search.max) q = q.lte("rent_kes", search.max);
      if (search.type) q = q.eq("house_type", search.type as never);
      if (search.br != null) q = q.gte("bedrooms", search.br);
      if (search.parking) q = q.eq("has_parking", true);
      if (search.internet) q = q.eq("has_internet", true);
      if (search.estate) q = q.eq("estates.slug", search.estate);

      if (search.sort === "price-low") q = q.order("rent_kes", { ascending: true });
      else if (search.sort === "price-high") q = q.order("rent_kes", { ascending: false });
      else q = q.order("created_at", { ascending: false });

      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  const activeCount = useMemo(() => Object.values(search).filter((v) => v !== undefined && v !== "").length, [search]);
  const apply = () => navigate({ search: filters, replace: true });
  const reset = () => { setFilters({}); navigate({ search: {}, replace: true }); };

  return (
    <PageShell>
      <Container className="py-8 sm:py-10">
        <div className="glass rounded-3xl p-5 sm:p-7 mb-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-success" /> Verified & available listings
              </div>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl tracking-tight">Find your next home</h1>
              <p className="mt-2 max-w-2xl text-muted-foreground">Search trusted rentals across Nyeri by estate, budget, bedrooms and amenities.</p>
            </div>
            {activeCount > 0 && <Badge variant="secondary" className="rounded-full">{activeCount} active filter{activeCount === 1 ? "" : "s"}</Badge>}
          </div>

          <div className="mt-6 flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search properties"
                className="h-11 pl-10 rounded-xl bg-background/60"
                placeholder="Search by house, estate or description…"
                value={filters.q ?? ""}
                onChange={(e) => setFilters({ ...filters, q: e.target.value || undefined })}
                onKeyDown={(e) => { if (e.key === "Enter") apply(); }}
              />
            </div>
            <Button onClick={apply} className="h-11 rounded-xl px-6 btn-sheen"><Search className="h-4 w-4" />Search homes</Button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="glass rounded-2xl p-5 h-fit lg:sticky lg:top-20">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" /><span className="font-medium">Filters</span></div>
              <button onClick={reset} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
            </div>
            <div className="space-y-4">
              <div>
                <Label>Estate</Label>
                <Select value={filters.estate ?? "all"} onValueChange={(v) => setFilters({ ...filters, estate: v === "all" ? undefined : v })}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="All estates" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">All estates</SelectItem>{estates?.map((e) => <SelectItem key={e.id} value={e.slug}>{e.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>House type</Label>
                <Select value={filters.type ?? "all"} onValueChange={(v) => setFilters({ ...filters, type: v === "all" ? undefined : v })}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Any type" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">Any type</SelectItem>{Object.entries(HOUSE_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Bedrooms</Label>
                <Select value={filters.br?.toString() ?? "any"} onValueChange={(v) => setFilters({ ...filters, br: v === "any" ? undefined : Number(v) })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="any">Any</SelectItem>{[0,1,2,3,4].map((n) => <SelectItem key={n} value={String(n)}>{n === 0 ? "Studio / bedsitter" : `${n}+ bedrooms`}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Min rent</Label><Input inputMode="numeric" type="number" min="0" placeholder="0" className="mt-1" value={filters.min ?? ""} onChange={(e) => setFilters({ ...filters, min: e.target.value ? Number(e.target.value) : undefined })} /></div>
                <div><Label>Max rent</Label><Input inputMode="numeric" type="number" min="0" placeholder="100000" className="mt-1" value={filters.max ?? ""} onChange={(e) => setFilters({ ...filters, max: e.target.value ? Number(e.target.value) : undefined })} /></div>
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer"><Checkbox checked={!!filters.parking} onCheckedChange={(v) => setFilters({ ...filters, parking: !!v })} />Has parking</label>
              <label className="flex items-center gap-2 text-sm cursor-pointer"><Checkbox checked={!!filters.internet} onCheckedChange={(v) => setFilters({ ...filters, internet: !!v })} />Internet available</label>
              <Button onClick={apply} className="w-full rounded-xl">Apply filters</Button>
            </div>
          </aside>

          <section>
            <div className="mb-4 flex items-center justify-between gap-3 flex-wrap">
              <div className="text-sm text-muted-foreground">
                {isLoading ? "Finding homes…" : `${properties?.length ?? 0} verified result${properties?.length === 1 ? "" : "s"}`}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <SaveSearchButton userId={user?.id} criteria={search} />
                <div className="flex items-center rounded-xl border border-border bg-card/70 p-1" aria-label="Property view">
                  <Button type="button" variant={view === "grid" ? "secondary" : "ghost"} size="icon" className="h-8 w-8 rounded-lg" onClick={() => setView("grid")} aria-label="Grid view"><Grid2X2 className="h-4 w-4" /></Button>
                  <Button type="button" variant={view === "list" ? "secondary" : "ghost"} size="icon" className="h-8 w-8 rounded-lg" onClick={() => setView("list")} aria-label="List view"><List className="h-4 w-4" /></Button>
                </div>
                <Select value={search.sort ?? "newest"} onValueChange={(v) => navigate({ search: { ...search, sort: v === "newest" ? undefined : v as "price-low" | "price-high" }, replace: true })}>
                  <SelectTrigger className="w-[180px] rounded-xl"><ArrowUpDown className="h-4 w-4 mr-2" /><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest first</SelectItem>
                    <SelectItem value="price-low">Lowest rent</SelectItem>
                    <SelectItem value="price-high">Highest rent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {isLoading ? (
              <div className={view === "grid" ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "space-y-4"}>{Array.from({ length: 6 }).map((_, i) => <div key={i} className={`glass rounded-2xl animate-pulse ${view === "grid" ? "h-80" : "h-28"}`} />)}</div>
            ) : error ? (
              <EmptyState icon={X} title="We couldn't load these homes" description="Check your connection and try again." action={<Button variant="outline" onClick={() => window.location.reload()}>Try again</Button>} />
            ) : properties && properties.length > 0 ? (
              <div className={view === "grid" ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "space-y-4"}>{properties.map((p) => <PropertyCard key={p.id} property={p} variant={view === "list" ? "row" : "grid"} />)}</div>
            ) : (
              <EmptyState icon={HomeIcon} title="No listings match those filters" description="Try widening your rent range, changing the estate, or clearing filters." action={<Button variant="outline" onClick={reset}>Clear filters</Button>} />
            )}
          </section>
        </div>
      </Container>
    </PageShell>
  );
}


function SaveSearchButton({ userId, criteria }: { userId?: string; criteria: z.infer<typeof searchSchema> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("My Nyeri home search");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!userId) return;
    const cleanCriteria = Object.fromEntries(Object.entries(criteria).filter(([, value]) => value !== undefined && value !== ""));
    if (Object.keys(cleanCriteria).length === 0) {
      toast.error("Add at least one search filter before saving.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("saved_searches").insert({
      user_id: userId,
      name: name.trim() || "My Nyeri home search",
      criteria: cleanCriteria,
      alerts_enabled: true,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Search saved. We'll keep it ready for you.");
    setOpen(false);
  };

  if (!userId) {
    return (
      <Button asChild variant="outline" className="rounded-xl">
        <Link to="/auth"><BookmarkPlus className="h-4 w-4" />Save search</Link>
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline" className="rounded-xl"><BookmarkPlus className="h-4 w-4" />Save search</Button></DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Save this search</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Name</Label>
            <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 2BR in Ngangarithi" maxLength={80} />
          </div>
          <div className="rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">
            Your current filters will be saved and can be reused from your dashboard.
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : <><Check className="h-4 w-4" />Save search</>}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
