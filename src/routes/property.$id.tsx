import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { MapPin, BedDouble, Bath, Car, Wifi, Zap, Droplets, ShieldCheck, ArrowLeft, Calendar as CalendarIcon, Share2, Maximize2, ChevronLeft, ChevronRight, Building2, ExternalLink } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatKES, HOUSE_TYPE_LABELS } from "@/lib/nhhms-utils";
import { FavoriteButton } from "@/components/nhhms/FavoriteButton";
import { PropertyCard } from "@/components/nhhms/ui";
import { ReputationPanel } from "@/components/nhhms/ReputationPanel";
import { useRecentlyViewed } from "@/hooks/use-recently-viewed";

export const Route = createFileRoute("/property/$id")({
  loader: async ({ params }) => {
    const { data, error } = await supabase
      .from("properties")
      .select("*, estates(name, slug), landlords(business_name, verified), property_images(url, caption, sort_order)")
      .eq("id", params.id)
      .eq("verification_status", "verified")
      .eq("status", "available")
      .maybeSingle();
    if (error) throw error;
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Property not found — NHHMS" }, { name: "robots", content: "noindex" }] };
    const title = `${loaderData.title} — ${(loaderData.estates as { name: string })?.name} · NHHMS`;
    const desc = `${HOUSE_TYPE_LABELS[loaderData.house_type] ?? loaderData.house_type} in ${(loaderData.estates as { name: string })?.name}, Nyeri. ${formatKES(loaderData.rent_kes)}/mo. Verified listing.`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        ...(loaderData.cover_image_url ? [
          { property: "og:image", content: loaderData.cover_image_url as string },
          { name: "twitter:image", content: loaderData.cover_image_url as string },
        ] : []),
      ],
    };
  },
  component: PropertyDetail,
  errorComponent: ({ error }) => (
    <div className="min-h-screen"><SiteHeader /><div className="max-w-2xl mx-auto py-20 px-4 text-center"><h1 className="text-2xl font-semibold">Could not load listing</h1><p className="text-muted-foreground mt-2">{error.message}</p><Button asChild className="mt-4"><Link to="/browse">Back to browse</Link></Button></div></div>
  ),
  notFoundComponent: () => (
    <div className="min-h-screen"><SiteHeader /><div className="max-w-2xl mx-auto py-20 px-4 text-center"><h1 className="text-2xl font-semibold">Listing unavailable</h1><p className="text-muted-foreground mt-2">This property may have been rented, unpublished, or is pending verification.</p><Button asChild className="mt-4"><Link to="/browse"><ArrowLeft className="h-4 w-4" />Browse other listings</Link></Button></div></div>
  ),
});

function PropertyDetail() {
  const p = Route.useLoaderData();
  const estate = p.estates as { name: string; slug: string } | null;
  const images = ((p.property_images as { url: string; sort_order: number }[] | null) ?? []).sort((a, b) => a.sort_order - b.sort_order);
  const gallery = images.length > 0 ? images.map((i) => i.url) : (p.cover_image_url ? [p.cover_image_url] : []);
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const { add: addRecentlyViewed } = useRecentlyViewed();

  useEffect(() => { addRecentlyViewed(p.id); }, [p.id, addRecentlyViewed]);

  const { data: similarProperties = [] } = useQuery({
    queryKey: ["similar-properties", p.id, p.estate_id, p.house_type],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("properties")
        .select("id, title, rent_kes, bedrooms, bathrooms, house_type, cover_image_url, has_parking, status, verification_status, estates(name)")
        .eq("verification_status", "verified")
        .eq("status", "available")
        .eq("estate_id", p.estate_id)
        .neq("id", p.id)
        .order("created_at", { ascending: false })
        .limit(4);
      if (error) throw error;
      return data ?? [];
    },
  });

  const shareProperty = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.title, text: `${p.title} — ${formatKES(p.rent_kes)}/month`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Property link copied");
      }
    } catch { /* user cancelled native share */ }
  };

  const previous = () => setActive((i) => (i - 1 + gallery.length) % gallery.length);
  const next = () => setActive((i) => (i + 1) % gallery.length);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        <Link to="/browse" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Back to browse</Link>

        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_320px]">
          <div>
            <div className="relative aspect-[16/10] bg-muted rounded-2xl overflow-hidden glass">
              {gallery[active] ? (
                <button className="group block h-full w-full" onClick={() => setLightbox(true)} aria-label="Open image gallery">
                  <img src={gallery[active]} alt={p.title} loading="eager" decoding="async" fetchPriority="high" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]" />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full glass-strong px-3 py-2 text-xs"><Maximize2 className="h-3.5 w-3.5" /> Full screen</span>
                </button>
              ) : (
                <div className="h-full w-full grid place-items-center text-muted-foreground">No image</div>
              )}
              {gallery.length > 1 && <>
                <button onClick={previous} aria-label="Previous image" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full glass-strong p-2"><ChevronLeft className="h-5 w-5" /></button>
                <button onClick={next} aria-label="Next image" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full glass-strong p-2"><ChevronRight className="h-5 w-5" /></button>
              </>}
            </div>
            {gallery.length > 1 && (
              <div className="mt-2 grid grid-cols-5 gap-2">
                {gallery.slice(0, 5).map((u, i) => (
                  <button key={i} onClick={() => setActive(i)} className={`aspect-square rounded-md overflow-hidden border-2 ${i === active ? "border-primary" : "border-transparent"}`}>
                    <img src={u} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <Card>
            <CardContent className="p-5 space-y-4">
              <Badge className="bg-success/10 text-success border-0"><ShieldCheck className="h-3 w-3 mr-1" />Verified</Badge>
              <div>
                <div className="text-3xl font-semibold text-primary">{formatKES(p.rent_kes)}<span className="text-sm text-muted-foreground font-normal">/month</span></div>
                {p.deposit_kes > 0 && <div className="text-xs text-muted-foreground mt-1">Deposit {formatKES(p.deposit_kes)}</div>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <BookingDialog propertyId={p.id} />
                <Button variant="outline" onClick={shareProperty}><Share2 className="h-4 w-4" />Share</Button>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-[11px] text-muted-foreground">House code: <span className="font-mono">{p.house_code}</span></span>
                <FavoriteButton propertyId={p.id} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_320px]">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{p.title}</h1>
            <div className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />{estate?.name}, Nyeri County
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Badge variant="secondary">{HOUSE_TYPE_LABELS[p.house_type] ?? p.house_type}</Badge>
              <Badge variant="outline"><BedDouble className="h-3 w-3 mr-1" />{p.bedrooms} bed</Badge>
              <Badge variant="outline"><Bath className="h-3 w-3 mr-1" />{p.bathrooms} bath</Badge>
              {p.has_parking && <Badge variant="outline"><Car className="h-3 w-3 mr-1" />Parking</Badge>}
              {p.has_internet && <Badge variant="outline"><Wifi className="h-3 w-3 mr-1" />Internet</Badge>}
              {p.has_electricity && <Badge variant="outline"><Zap className="h-3 w-3 mr-1" />Electricity</Badge>}
              <Badge variant="outline"><Droplets className="h-3 w-3 mr-1" />Water {p.water_reliability}/5</Badge>
            </div>

            {p.description && (
              <div className="mt-6 prose prose-sm max-w-none">
                <h3 className="text-lg font-semibold">About this house</h3>
                <p className="text-foreground/85 whitespace-pre-line">{p.description}</p>
              </div>
            )}

            {p.security_features && p.security_features.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold">Security features</h3>
                <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
                  {p.security_features.map((f: string) => (
                    <li key={f} className="flex items-center gap-2 text-muted-foreground"><ShieldCheck className="h-4 w-4 text-primary" /> {f}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <aside className="space-y-4">
            <Card><CardContent className="p-5">
              <div className="text-sm font-semibold">Verification</div>
              <p className="mt-1 text-xs text-muted-foreground">This property was inspected and confirmed by a county-registered verifier{p.verified_at ? ` on ${new Date(p.verified_at).toLocaleDateString()}` : ""}.</p>
            </CardContent></Card>
            <ReputationPanel
              propertyId={p.id}
              landlordId={p.landlord_id}
              propertyVerified={p.verification_status === "verified"}
              landlordVerified={(p.landlords as { verified?: boolean } | null)?.verified === true}
            />
            <Card><CardContent className="p-5">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Building2 className="h-5 w-5" /></div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">Listed by</div>
                  <div className="mt-1 text-sm">{(p.landlords as { business_name: string | null; verified: boolean } | null)?.business_name ?? "Verified landlord"}</div>
                  {(p.landlords as { verified?: boolean } | null)?.verified && <div className="mt-1 inline-flex items-center gap-1 text-xs text-success"><ShieldCheck className="h-3.5 w-3.5" />Verified landlord</div>}
                </div>
              </div>
            </CardContent></Card>
            <Card><CardContent className="p-5">
              <div className="text-sm font-semibold">Location</div>
              <p className="mt-1 text-xs text-muted-foreground">{estate?.name}, Nyeri County</p>
              {p.lat && p.lng && <p className="text-xs font-mono text-muted-foreground mt-1">{Number(p.lat).toFixed(4)}, {Number(p.lng).toFixed(4)}</p>}
            </CardContent></Card>
          </aside>
        </div>

        {similarProperties.length > 0 && (
          <section className="mt-14 border-t border-border pt-10">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">More nearby</div>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl tracking-tight">Similar homes in {estate?.name ?? "Nyeri"}</h2>
                <p className="mt-2 text-sm text-muted-foreground">More verified properties with a similar location and home type.</p>
              </div>
              <Button asChild variant="outline" className="rounded-xl"><Link to="/browse" search={{ estate: estate?.slug }}><ExternalLink className="h-4 w-4" />Browse more</Link></Button>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {similarProperties.map((sp) => (
                <div key={sp.id}>
                  <PropertyCard property={sp as never} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
      <SiteFooter />
    {lightbox && gallery.length > 0 && (
      <div className="fixed inset-0 z-50 bg-black/90 p-4 sm:p-8 flex items-center justify-center" role="dialog" aria-modal="true" aria-label="Property image gallery" onClick={() => setLightbox(false)}>
        <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white" onClick={() => setLightbox(false)} aria-label="Close gallery">×</button>
        <img src={gallery[active]} alt={p.title} className="max-h-[90vh] max-w-[94vw] object-contain" onClick={(e) => e.stopPropagation()} />
        {gallery.length > 1 && <>
          <button className="absolute left-4 sm:left-8 rounded-full bg-white/10 p-3 text-white" onClick={(e) => { e.stopPropagation(); previous(); }} aria-label="Previous image"><ChevronLeft /></button>
          <button className="absolute right-4 sm:right-8 rounded-full bg-white/10 p-3 text-white" onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Next image"><ChevronRight /></button>
        </>}
      </div>
    )}
    </div>
  );
}

const bookingSchema = z.object({
  contact_phone: z.string().trim().min(7, "Enter a valid phone").max(20),
  message: z.string().trim().max(500).optional(),
  scheduled_at: z.string().optional(),
});

function BookingDialog({ propertyId }: { propertyId: string }) {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ contact_phone: "", message: "", scheduled_at: "" });

  useEffect(() => { if (!open) setForm({ contact_phone: "", message: "", scheduled_at: "" }); }, [open]);

  const [err, setErr] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = bookingSchema.parse(form);
      if (!user) throw new Error("Please sign in to request a viewing.");
      const { error } = await supabase.rpc("request_property_viewing", {
        p_property_id: propertyId,
        p_contact_phone: parsed.contact_phone,
        p_message: parsed.message || null,
        p_scheduled_at: parsed.scheduled_at ? new Date(parsed.scheduled_at).toISOString() : null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setErr(null);
      toast.success("Viewing requested — the landlord will contact you.");
      setOpen(false);
      router.invalidate();
    },
    onError: (e: unknown) => {
      const msg =
        e instanceof z.ZodError
          ? (e.issues[0]?.message ?? "Please check the form details.")
          : e instanceof Error
            ? e.message
            : "Something went wrong. Please try again.";
      setErr(msg);
      toast.error(msg);
    },
  });

  if (!user) {
    return <Button asChild className="w-full"><Link to="/auth"><CalendarIcon className="h-4 w-4" />Sign in to book a viewing</Link></Button>;
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button className="w-full"><CalendarIcon className="h-4 w-4" />Request a viewing</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Request a viewing</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Contact phone *</Label><Input placeholder="0712 345 678" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} /></div>
          <div><Label>Preferred date & time</Label><Input type="datetime-local" min={new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16)} value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} /></div>
          <div><Label>Message (optional)</Label><Textarea rows={3} maxLength={500} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Any questions or special requests?" /></div>
          {err && (
            <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {err}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>{mutation.isPending ? "Sending…" : "Send request"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
