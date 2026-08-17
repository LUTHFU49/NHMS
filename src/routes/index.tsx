import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  Car,
  CheckCircle2,
  ChevronRight,
  Home as HomeIcon,
  House,
  MapPin,
  MapPinned,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FavoriteButton } from "@/components/nhhms/FavoriteButton";
import { LazyImg, PageShell, Container, Section, EmptyState, Eyebrow } from "@/components/nhhms/ui";
import { HOUSE_TYPE_LABELS, formatKES } from "@/lib/nhhms-utils";
import heroImg from "@/assets/nyeri-hero.jpg";

const quickFilters = [
  { label: "Under KSh 10K", search: { max: 10000 } },
  { label: "1 Bedroom", search: { br: 1 } },
  { label: "2 Bedrooms", search: { br: 2 } },
  { label: "Houses", search: { type: "bungalow" } },
  { label: "Parking", search: { parking: true } },
  { label: "Internet", search: { internet: true } },
  { label: "Verified only", search: {} },
];

const propertyMapQuery = {
  queryKey: ["home-property-map"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("properties")
      .select("id, title, rent_kes, lat, lng, cover_image_url, house_type, bedrooms, estates(name, slug)")
      .eq("verification_status", "verified")
      .eq("status", "available")
      .not("lat", "is", null)
      .not("lng", "is", null)
      .order("created_at", { ascending: false })
      .limit(36);
    if (error) throw error;
    return data ?? [];
  },
};

const featuredQuery = {
  queryKey: ["home-featured-properties"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("properties")
      .select("id, title, rent_kes, bedrooms, bathrooms, house_type, cover_image_url, has_parking, has_internet, status, verification_status, created_at, estates(name, slug)")
      .eq("verification_status", "verified")
      .eq("status", "available")
      .order("created_at", { ascending: false })
      .limit(12);
    if (error) throw error;
    return data ?? [];
  },
};

const estatesQuery = {
  queryKey: ["home-estates"],
  queryFn: async () => {
    const { data, error } = await supabase.from("estates").select("id, name, slug").eq("is_active", true).order("name");
    if (error) throw error;
    return data ?? [];
  },
};

const statsQuery = {
  queryKey: ["home-platform-stats"],
  queryFn: async () => {
    const count = async (table: keyof Database["public"]["Tables"], filters?: (q: any) => any) => {
      let q: any = supabase.from(table).select("id", { count: "exact", head: true });
      if (filters) q = filters(q);
      const result = await q;
      return result.count ?? 0;
    };

    const [properties, landlords, houseHunters, estates] = await Promise.all([
      count("properties", (q) => q.eq("verification_status", "verified").eq("status", "available")),
      count("landlords"),
      count("house_hunters"),
      count("estates", (q) => q.eq("is_active", true)),
    ]);

    return { properties, landlords, houseHunters, estates };
  },
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nyeri Home Hub — Verified Rental Homes in Nyeri" },
      { name: "description", content: "Find verified rental homes, apartments and houses across Nyeri County. Discover trusted landlords, compare properties and book viewings through Nyeri Home Hub." },
      { property: "og:title", content: "Nyeri Home Hub — Verified Rental Homes in Nyeri" },
      { property: "og:description", content: "Find verified rental homes across Nyeri County from trusted landlords." },
    ],
    links: [{ rel: "preload", as: "image", href: heroImg, fetchPriority: "high" }],
  }),
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [selectedMapProperty, setSelectedMapProperty] = useState<any>(null);

  const featuredQ = useQuery({ ...featuredQuery, staleTime: 30_000 });
  const mapQ = useQuery({ ...propertyMapQuery, staleTime: 60_000 });
  const estatesQ = useQuery({ ...estatesQuery, staleTime: 300_000 });
  const statsQ = useQuery({ ...statsQuery, staleTime: 120_000 });

  const featured = featuredQ.data ?? [];
  const estates = estatesQ.data ?? [];
  const stats = statsQ.data ?? { properties: 0, landlords: 0, houseHunters: 0, estates: estates.length };

  const locationCards = useMemo(() => {
    return estates.slice(0, 6).map((estate, index) => {
      const match = featured.find((p) => (p.estates as { slug?: string } | null)?.slug === estate.slug);
      return {
        ...estate,
        image: match?.cover_image_url ?? heroImg,
        position: ["center", "28% center", "72% center", "center", "35% center", "68% center"][index] ?? "center",
        count: featured.filter((p) => (p.estates as { slug?: string } | null)?.slug === estate.slug).length,
      };
    });
  }, [estates, featured]);

  const searchHomes = (event?: FormEvent) => {
    event?.preventDefault();
    navigate({
      to: "/browse",
      search: {
        q: location.trim() || undefined,
        type: type || undefined,
        br: bedrooms ? Number(bedrooms) : undefined,
        min: minRent ? Number(minRent) : undefined,
        max: maxRent ? Number(maxRent) : undefined,
      },
    });
  };

  const applyQuickFilter = (filter: (typeof quickFilters)[number]) => {
    navigate({ to: "/browse", search: filter.search as any });
  };

  return (
    <PageShell>
      {/* HERO */}
      <section className="relative overflow-hidden px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-[28px] sm:rounded-[36px] min-h-[620px] sm:min-h-[700px] flex items-end">
          <LazyImg priority src={heroImg} alt="Nyeri landscape and homes" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,14,28,.16)_0%,rgba(4,14,28,.30)_38%,rgba(4,14,28,.92)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(49,130,246,.30),transparent_34%)]" />

          <Container className="relative z-10 w-full pb-7 pt-36 sm:pb-10 sm:pt-44 lg:pb-12">
            <div className="max-w-4xl animate-fade-up">
              <Badge className="rounded-full border-white/20 bg-white/10 px-3 py-1.5 text-white backdrop-blur-xl hover:bg-white/15">
                <ShieldCheck className="mr-1.5 h-3.5 w-3.5 text-blue-200" /> Nyeri's verified rental marketplace
              </Badge>
              <h1 className="mt-5 max-w-4xl text-balance font-display text-5xl font-semibold leading-[.94] tracking-[-.045em] text-white sm:text-7xl lg:text-[5.7rem]">
                Find your next <span className="text-blue-300">home</span> in Nyeri.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-white/78 sm:text-lg">
                Discover verified rental homes from trusted landlords across Nyeri County — with clearer pricing, safer viewings and a better way to search.
              </p>
            </div>

            <form onSubmit={searchHomes} className="mt-8 max-w-6xl rounded-[24px] border border-white/25 bg-white/95 p-2 shadow-[0_28px_80px_-24px_rgba(0,0,0,.55)] backdrop-blur-2xl dark:bg-slate-950/90">
              <div className="grid gap-2 lg:grid-cols-[1.4fr_1fr_.8fr_.9fr_.9fr_auto]">
                <div className="flex min-h-14 items-center gap-3 rounded-2xl px-4 hover:bg-slate-100/80 dark:hover:bg-white/5">
                  <MapPin className="h-5 w-5 shrink-0 text-blue-600" />
                  <div className="min-w-0 flex-1">
                    <label className="block text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">Location</label>
                    <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Nyeri Town, Ngangarithi..." className="h-7 border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0" />
                  </div>
                </div>
                <div className="flex min-h-14 items-center gap-3 rounded-2xl px-4 hover:bg-slate-100/80 dark:hover:bg-white/5">
                  <House className="h-5 w-5 shrink-0 text-blue-600" />
                  <div className="min-w-0 flex-1">
                    <label className="block text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">Property type</label>
                    <Select value={type} onValueChange={setType}>
                      <SelectTrigger className="h-7 border-0 bg-transparent p-0 text-sm shadow-none focus:ring-0"><SelectValue placeholder="Any type" /></SelectTrigger>
                      <SelectContent>{Object.entries(HOUSE_TYPE_LABELS).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex min-h-14 items-center gap-3 rounded-2xl px-4 hover:bg-slate-100/80 dark:hover:bg-white/5">
                  <BedDouble className="h-5 w-5 shrink-0 text-blue-600" />
                  <div className="min-w-0 flex-1">
                    <label className="block text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">Bedrooms</label>
                    <Select value={bedrooms} onValueChange={setBedrooms}>
                      <SelectTrigger className="h-7 border-0 bg-transparent p-0 text-sm shadow-none focus:ring-0"><SelectValue placeholder="Any" /></SelectTrigger>
                      <SelectContent>{[1, 2, 3, 4].map((n) => <SelectItem key={n} value={String(n)}>{n}+ bedrooms</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex min-h-14 items-center gap-3 rounded-2xl px-4 hover:bg-slate-100/80 dark:hover:bg-white/5">
                  <Wallet className="h-5 w-5 shrink-0 text-blue-600" />
                  <div className="min-w-0 flex-1">
                    <label className="block text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">Min rent</label>
                    <Input inputMode="numeric" value={minRent} onChange={(e) => setMinRent(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 5000" className="h-7 border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0" />
                  </div>
                </div>
                <div className="flex min-h-14 items-center gap-3 rounded-2xl px-4 hover:bg-slate-100/80 dark:hover:bg-white/5">
                  <Wallet className="h-5 w-5 shrink-0 text-blue-600" />
                  <div className="min-w-0 flex-1">
                    <label className="block text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">Max rent</label>
                    <Input inputMode="numeric" value={maxRent} onChange={(e) => setMaxRent(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 20000" className="h-7 border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0" />
                  </div>
                </div>
                <Button type="submit" className="min-h-14 rounded-2xl bg-blue-600 px-6 text-white shadow-lg shadow-blue-600/25 hover:bg-blue-700 btn-sheen">
                  <Search className="h-4 w-4" /> <span>Search homes</span>
                </Button>
              </div>
            </form>

            <div className="mt-3 flex max-w-6xl flex-wrap gap-2">
              {quickFilters.map((filter) => (
                <button key={filter.label} type="button" onClick={() => applyQuickFilter(filter)} className="ring-glow rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white/90 backdrop-blur-md hover:bg-white/18 hover:text-white">
                  {filter.label}
                </button>
              ))}
            </div>
          </Container>
        </div>
      </section>

      {/* TRUST STATS */}
      <section className="relative z-20 -mt-5 px-5 sm:-mt-7">
        <Container>
          <div className="grid overflow-hidden rounded-[22px] border border-border/70 bg-card/95 shadow-[0_24px_60px_-30px_rgba(15,23,42,.28)] backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: ShieldCheck, value: stats.properties, label: "Verified homes", tone: "text-blue-600" },
              { icon: Users, value: stats.landlords, label: "Trusted landlords", tone: "text-indigo-600" },
              { icon: Building2, value: stats.estates, label: "Active locations", tone: "text-cyan-600" },
              { icon: CheckCircle2, value: stats.houseHunters, label: "House hunters", tone: "text-emerald-600" },
            ].map((item, index) => (
              <div key={item.label} className={`flex items-center gap-4 px-5 py-5 sm:px-6 lg:py-6 ${index > 0 ? "border-t border-border/70 sm:border-l sm:border-t-0" : ""}`}>
                <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-50 dark:bg-blue-950/40 ${item.tone}`}><item.icon className="h-5 w-5" /></div>
                <div>
                  <div className="font-display text-2xl font-semibold tracking-tight">{item.value || "—"}{item.value ? "+" : ""}</div>
                  <div className="text-xs text-muted-foreground">{item.label}</div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* FEATURED */}
      <Section size="lg">
        <Container>
          <SectionIntro eyebrow="Featured homes" title="Properties worth seeing." description="Freshly verified homes from the NHHMS marketplace." action={<Button asChild variant="ghost" className="rounded-full"><Link to="/browse">View all homes <ArrowRight className="h-4 w-4" /></Link></Button>} />
          {featuredQ.isLoading ? <PropertySkeletonGrid /> : featuredQ.error ? <ErrorStrip /> : featured.length === 0 ? (
            <EmptyState title="No verified homes yet" description="New properties are being added regularly. Landlords can list a property to appear here." action={<Button asChild><Link to="/auth">List your property</Link></Button>} />
          ) : (
            <div className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {featured.slice(0, 8).map((property) => <PremiumPropertyCard key={property.id} property={property} />)}
            </div>
          )}
        </Container>
      </Section>

      {/* LOCATIONS */}
      <Section tone="surface" size="lg">
        <Container>
          <SectionIntro eyebrow="Explore Nyeri" title="Homes by location." description="Start with the neighborhoods currently covered by NHHMS." action={<Button asChild variant="outline" className="rounded-full"><Link to="/estates">Explore estates <ArrowRight className="h-4 w-4" /></Link></Button>} />
          {locationCards.length ? (
            <div className="mt-9 flex snap-x gap-4 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {locationCards.map((estate) => (
                <Link key={estate.id} to="/browse" search={{ estate: estate.slug }} className="group relative min-w-[210px] snap-start overflow-hidden rounded-[22px] border border-white/20 shadow-sm sm:min-w-[240px] lg:min-w-0 lg:flex-1">
                  <div className="aspect-[.82] bg-slate-200">
                    <LazyImg src={estate.image} alt={estate.name} style={{ objectPosition: estate.position }} className="transition duration-700 group-hover:scale-105" />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <div className="font-display text-xl font-semibold">{estate.name}</div>
                    <div className="mt-1 text-xs text-white/70">{estate.count ? `${estate.count} featured homes` : "Browse available homes"}</div>
                    <ChevronRight className="mt-3 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              ))}
            </div>
          ) : <EmptyState title="Locations are being prepared" description="Check back soon as NHHMS expands its Nyeri coverage." />}
        </Container>
      </Section>

      {/* INTERACTIVE MAP */}
      <Section size="lg" className="scroll-mt-24" id="property-map">
        <Container>
          <SectionIntro eyebrow="Live property map" title="Explore verified homes around Nyeri." description="Browse available homes by location and open a property directly from the map." action={<Button asChild variant="outline" className="rounded-full"><Link to="/browse">Open full property explorer <ArrowRight className="h-4 w-4" /></Link></Button>} />
          <div className="mt-9 grid overflow-hidden rounded-[30px] border border-border bg-card shadow-[0_24px_70px_-34px_rgba(15,23,42,.35)] lg:grid-cols-[.72fr_1.28fr]">
            <div className="relative overflow-hidden bg-slate-950 p-7 text-white sm:p-9">
              <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-500/25 blur-3xl" />
              <MapPinned className="relative h-7 w-7 text-blue-300" />
              <h3 className="relative mt-5 max-w-md font-display text-3xl font-semibold tracking-tight sm:text-4xl">Find homes by where you want to live.</h3>
              <p className="relative mt-4 max-w-md text-sm leading-6 text-white/65">Verified properties with coordinates appear as live pins. Select a pin to preview the home, then open the full listing.</p>
              <div className="relative mt-8 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/[.06] p-4"><div className="text-2xl font-display font-semibold">{mapQ.data?.length ?? 0}</div><div className="mt-1 text-xs text-white/55">Mapped homes</div></div>
                <div className="rounded-2xl border border-white/10 bg-white/[.06] p-4"><div className="text-2xl font-display font-semibold">{locationCards.length}</div><div className="mt-1 text-xs text-white/55">Covered areas</div></div>
              </div>
              {selectedMapProperty && <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/10 bg-white/[.08] p-3 backdrop-blur-xl">
                <div className="flex gap-3">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white/10">{selectedMapProperty.cover_image_url ? <LazyImg src={selectedMapProperty.cover_image_url} alt={selectedMapProperty.title} /> : <div className="grid h-full place-items-center"><HomeIcon className="h-5 w-5 opacity-40" /></div>}</div>
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-[.14em] text-blue-200">Verified home</div>
                    <div className="mt-1 line-clamp-2 text-sm font-semibold">{selectedMapProperty.title}</div>
                    <div className="mt-1 text-xs text-white/60">{selectedMapProperty.estates?.name ?? "Nyeri"} · {formatKES(selectedMapProperty.rent_kes)}/mo</div>
                    <Link to="/property/$id" params={{ id: selectedMapProperty.id }} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-200 hover:text-white">View property <ArrowUpRight className="h-3 w-3" /></Link>
                  </div>
                </div>
              </div>}
            </div>

            <div className="relative min-h-[460px] overflow-hidden bg-slate-200 dark:bg-slate-900">
              <iframe title="Nyeri property map" className="absolute inset-0 h-full w-full border-0 opacity-90 dark:opacity-70" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=36.88%2C-0.49%2C37.02%2C-0.34&layer=mapnik&marker=-0.4167%2C36.9476" />
              <div className="absolute inset-0 bg-gradient-to-t from-white/10 via-transparent to-white/10 pointer-events-none dark:from-black/10 dark:to-black/10" />
              {mapQ.isLoading ? <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm">Loading property pins…</div> : mapQ.error ? <div className="absolute left-4 top-4 rounded-2xl border border-red-200 bg-white/95 p-3 text-xs text-red-700 shadow-lg">Map properties could not be loaded.</div> : (mapQ.data ?? []).map((property: any, index: number) => {
                const lat = Number(property.lat);
                const lng = Number(property.lng);
                const left = Math.min(92, Math.max(8, ((lng - 36.88) / 0.14) * 100));
                const top = Math.min(88, Math.max(10, (1 - ((lat + 0.49) / 0.15)) * 100));
                return <button key={property.id} type="button" onClick={() => setSelectedMapProperty(property)} aria-label={`View ${property.title}`} className="group absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${left}%`, top: `${top}%` }}>
                  <span className="grid h-9 w-9 place-items-center rounded-full border-4 border-white bg-blue-600 text-white shadow-xl shadow-blue-600/35 transition duration-200 group-hover:scale-110 group-focus-visible:scale-110"><MapPin className="h-4 w-4 fill-current" /></span>
                  <span className="pointer-events-none absolute left-1/2 top-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/90 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 shadow-lg transition group-hover:opacity-100">{formatKES(property.rent_kes)}</span>
                </button>;
              })}
              <div className="absolute bottom-4 right-4 rounded-xl border border-white/60 bg-white/90 px-3 py-2 text-[11px] font-medium text-slate-700 shadow-lg backdrop-blur dark:border-white/10 dark:bg-slate-950/85 dark:text-white">Select a pin to preview a verified home</div>
            </div>
          </div>
        </Container>
      </Section>

      {/* HOW IT WORKS */}
      <section id="how-it-works"><Section tone="surface" size="lg">
        <Container>
          <SectionIntro eyebrow="Simple by design" title="Find a home in 4 simple steps." description="NHHMS keeps the journey clear from first search to viewing." />
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              { n: "01", icon: Search, title: "Search", text: "Find homes that match your budget, location and needs." },
              { n: "02", icon: ShieldCheck, title: "Verify", text: "Browse listings that have passed the NHHMS verification process." },
              { n: "03", icon: MessageCircle, title: "Book a viewing", text: "Request a convenient viewing directly through the platform." },
              { n: "04", icon: CheckCircle2, title: "Move in", text: "Connect with the landlord and keep your rental journey organized." },
            ].map((step) => (
              <div key={step.n} className="group rounded-[24px] border border-border bg-card p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5">
                <div className="flex items-center justify-between"><span className="font-mono text-xs text-muted-foreground">{step.n}</span><div className="grid h-10 w-10 place-items-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40"><step.icon className="h-5 w-5" /></div></div>
                <h3 className="mt-7 font-display text-xl font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section></section>

      {/* TRUST */}
      <Section size="lg">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-end">
            <div>
              <Eyebrow>Built around trust</Eyebrow>
              <h2 className="mt-3 max-w-xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">Rent with confidence.</h2>
              <p className="mt-4 max-w-lg text-muted-foreground">NHHMS is designed to make local house hunting less uncertain — with verification, accountability and clearer workflows.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                [ShieldCheck, "Verified properties", "Listings are reviewed before appearing on the marketplace."],
                [Users, "Trusted landlords", "Profiles and property relationships create accountability."],
                [BadgeCheck, "No duplicates", "Designed to reduce repeated or misleading property listings."],
                [Wallet, "Clear rental workflow", "Bookings, notifications and payments can stay connected to your account."],
              ].map(([Icon, title, text]) => {
                const C = Icon as typeof ShieldCheck;
                return <div key={title as string} className="rounded-[22px] border border-border bg-card p-5"><C className="h-5 w-5 text-blue-600" /><div className="mt-4 font-semibold">{title as string}</div><p className="mt-1 text-sm leading-5 text-muted-foreground">{text as string}</p></div>;
              })}
            </div>
          </div>
        </Container>
      </Section>

      {/* LANDLORD CTA */}
      <section className="px-3 sm:px-4">
        <Container className="overflow-hidden rounded-[30px] bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 px-6 py-10 text-white shadow-[0_30px_90px_-35px_rgba(37,99,235,.65)] sm:px-10 sm:py-14 lg:px-14">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_.72fr]">
            <div>
              <Badge className="border-white/20 bg-white/10 text-white hover:bg-white/15"><Sparkles className="mr-1.5 h-3.5 w-3.5" />For landlords</Badge>
              <h2 className="mt-5 max-w-2xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">Have a property to rent?</h2>
              <p className="mt-4 max-w-xl text-white/75">Reach house hunters across Nyeri County and manage your property through a more organized rental workflow.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild size="lg" className="rounded-xl bg-white text-blue-700 hover:bg-white/90"><Link to="/auth">List your property <ArrowUpRight className="h-4 w-4" /></Link></Button>
                <Button asChild size="lg" variant="outline" className="rounded-xl border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white"><Link to="/about">Learn how it works</Link></Button>
              </div>
            </div>
            <div className="relative hidden min-h-[260px] overflow-hidden rounded-[26px] border border-white/15 bg-white/10 lg:block">
              <LazyImg src={heroImg} alt="Property and Nyeri landscape" className="absolute inset-0 opacity-75" />
              <div className="absolute inset-0 bg-gradient-to-t from-blue-900/90 via-blue-900/15 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl">
                <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><HomeIcon className="h-5 w-5" /></div><div><div className="font-semibold">List once. Reach more renters.</div><div className="text-xs text-white/65">NHHMS · Nyeri County</div></div></div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* RECENTLY VERIFIED */}
      <Section size="lg">
        <Container>
          <SectionIntro eyebrow="Live marketplace" title="Recently verified homes." description="See the latest properties added to the verified inventory." action={<Button asChild variant="ghost" className="rounded-full"><Link to="/browse">Browse everything <ArrowRight className="h-4 w-4" /></Link></Button>} />
          <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {featured.slice(4, 8).map((property) => <CompactPropertyCard key={property.id} property={property} />)}
          </div>
        </Container>
      </Section>

      {/* SAVED SEARCH */}
      <Section tone="surface" size="md">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] border border-border bg-card p-7 sm:flex-row sm:items-center sm:p-9">
            <div className="flex items-start gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40"><Star className="h-5 w-5" /></div><div><Eyebrow>Stay ahead</Eyebrow><h2 className="mt-2 font-display text-2xl font-semibold">Don't miss your next home.</h2><p className="mt-1 max-w-xl text-sm text-muted-foreground">Save a search and get notified when matching properties become available.</p></div></div>
            <Button asChild className="rounded-xl"><Link to="/auth">Create a saved search <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </Container>
      </Section>

      {/* FINAL STATS */}
      <Section size="md">
        <Container>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [stats.properties, "Verified homes", ShieldCheck],
              [stats.landlords, "Trusted landlords", Users],
              [stats.estates, "Covered locations", Building2],
              [stats.houseHunters, "House hunters", HomeIcon],
            ].map(([value, label, Icon]) => { const C = Icon as typeof HomeIcon; return <div key={label as string} className="rounded-[22px] border border-border bg-card p-6 text-center"><C className="mx-auto h-5 w-5 text-blue-600" /><div className="mt-3 font-display text-3xl font-semibold">{value as number ? `${value}+` : "—"}</div><div className="mt-1 text-xs text-muted-foreground">{label as string}</div></div>; })}
          </div>
        </Container>
      </Section>
    </PageShell>
  );
}

function SectionIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="flex flex-wrap items-end justify-between gap-5"><div><Eyebrow>{eyebrow}</Eyebrow><h2 className="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p></div>{action}</div>;
}

function PremiumPropertyCard({ property }: { property: any }) {
  const estate = (property.estates as { name?: string } | null)?.name ?? "Nyeri";
  return <Link to="/property/$id" params={{ id: property.id }} className="group block h-full">
    <article className="h-full overflow-hidden rounded-[24px] border border-border bg-card shadow-[0_12px_40px_-24px_rgba(15,23,42,.35)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_55px_-26px_rgba(15,23,42,.4)]">
      <div className="relative aspect-[1.05] overflow-hidden bg-muted">
        {property.cover_image_url ? <LazyImg src={property.cover_image_url} alt={property.title} className="transition duration-700 group-hover:scale-[1.04]" /> : <div className="grid h-full place-items-center text-muted-foreground"><HomeIcon className="h-10 w-10 opacity-30" /></div>}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <Badge className="rounded-full border-white/25 bg-slate-950/55 text-white backdrop-blur-md"><ShieldCheck className="mr-1 h-3 w-3" /> Verified</Badge>
          <FavoriteButton propertyId={property.id} />
        </div>
        <div className="absolute bottom-3 left-3 rounded-full bg-white/92 px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm backdrop-blur">{HOUSE_TYPE_LABELS[property.house_type] ?? property.house_type}</div>
      </div>
      <div className="p-5">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5 text-blue-600" />{estate}, Nyeri</div>
        <h3 className="mt-2 line-clamp-2 font-display text-lg font-semibold leading-tight group-hover:text-blue-600">{property.title}</h3>
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" />{property.bedrooms ?? 0}</span>
          {property.bathrooms != null && <span className="inline-flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{property.bathrooms}</span>}
          {property.has_parking && <span className="inline-flex items-center gap-1"><Car className="h-3.5 w-3.5" />Parking</span>}
        </div>
        <div className="mt-5 flex items-end justify-between gap-3"><div><span className="font-display text-xl font-semibold">{formatKES(property.rent_kes)}</span><span className="text-xs text-muted-foreground"> / month</span></div><span className="grid h-9 w-9 place-items-center rounded-full bg-blue-600 text-white transition group-hover:translate-x-0.5"><ArrowUpRight className="h-4 w-4" /></span></div>
      </div>
    </article>
  </Link>;
}

function CompactPropertyCard({ property }: { property: any }) {
  const estate = (property.estates as { name?: string } | null)?.name ?? "Nyeri";
  return <Link to="/property/$id" params={{ id: property.id }} className="group flex gap-3 rounded-[20px] border border-border bg-card p-3 hover:-translate-y-0.5 hover:shadow-lg">
    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-muted">{property.cover_image_url ? <LazyImg src={property.cover_image_url} alt={property.title} className="transition duration-500 group-hover:scale-105" /> : <div className="grid h-full place-items-center"><HomeIcon className="h-5 w-5 opacity-30" /></div>}</div>
    <div className="min-w-0 py-1"><div className="flex items-center gap-1 text-[10px] uppercase tracking-[.12em] text-blue-600"><ShieldCheck className="h-3 w-3" /> Verified</div><h3 className="mt-1 line-clamp-2 font-semibold leading-tight">{property.title}</h3><p className="mt-1 text-xs text-muted-foreground">{estate} · {formatKES(property.rent_kes)}/mo</p></div>
  </Link>;
}

function PropertySkeletonGrid() {
  return <div className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="overflow-hidden rounded-[24px] border border-border bg-card"><div className="aspect-[1.05] animate-pulse bg-muted" /><div className="space-y-3 p-5"><div className="h-3 w-24 animate-pulse rounded bg-muted" /><div className="h-5 w-4/5 animate-pulse rounded bg-muted" /><div className="h-3 w-1/2 animate-pulse rounded bg-muted" /><div className="h-6 w-2/5 animate-pulse rounded bg-muted" /></div></div>)}</div>;
}

function ErrorStrip() {
  return <div className="mt-9 rounded-[22px] border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-200">Unable to load featured homes right now. Please use <Link to="/browse" className="font-semibold underline underline-offset-4">Browse</Link> to try again.</div>;
}
