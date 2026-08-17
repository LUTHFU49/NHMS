import type { ReactNode, ImgHTMLAttributes } from "react";
import { Link } from "@tanstack/react-router";
import { MapPin, Home as HomeIcon, ArrowUpRight, ShieldCheck, BedDouble, Bath, Car } from "lucide-react";
import { FavoriteButton } from "@/components/nhhms/FavoriteButton";
import { cn } from "@/lib/utils";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatKES, HOUSE_TYPE_LABELS } from "@/lib/nhhms-utils";

/* ─── Shared Civic Slate primitives ─────────────────────────────── */

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-h-screen bg-background flex flex-col", className)}>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

export function Container({
  children,
  className,
  size = "7xl",
}: {
  children: ReactNode;
  className?: string;
  size?: "4xl" | "5xl" | "6xl" | "7xl";
}) {
  const max = { "4xl": "max-w-4xl", "5xl": "max-w-5xl", "6xl": "max-w-6xl", "7xl": "max-w-7xl" }[size];
  return <div className={cn("mx-auto w-full px-4 sm:px-6", max, className)}>{children}</div>;
}

export function Section({
  children,
  className,
  id,
  tone = "default",
  size = "md",
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  tone?: "default" | "surface";
  size?: "sm" | "md" | "lg";
}) {
  const py = { sm: "py-10 sm:py-14", md: "py-14 sm:py-20", lg: "py-16 sm:py-24" }[size];
  const bg = tone === "surface" ? "bg-surface border-y border-border" : "";
  return <section id={id} className={cn(py, bg, className)}>{children}</section>;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("text-[10px] uppercase tracking-[0.2em] text-muted-foreground", className)}>
      {children}
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-end justify-between gap-4 flex-wrap border-b border-border pb-4", className)}>
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className="mt-2 font-display text-4xl sm:text-5xl tracking-tight">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/* ─── Image primitive: lazy + async decode by default ───────────── */

type LazyImgProps = ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean };

export function LazyImg({ priority, className, alt = "", ...rest }: LazyImgProps) {
  return (
    <img
      {...rest}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}

/* ─── PropertyCard: unified listing card used across pages ──────── */

type PropertyLike = {
  id: string;
  title: string;
  rent_kes: number;
  house_type: string;
  cover_image_url: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  has_parking?: boolean | null;
  status?: string | null;
  verification_status?: string | null;
  estates: { name: string } | null;
};

export function PropertyCard({
  property,
  variant = "grid",
}: {
  property: PropertyLike;
  variant?: "grid" | "row";
}) {
  const p = property;
  const estateName = p.estates?.name ?? "Nyeri";
  const typeLabel = HOUSE_TYPE_LABELS[p.house_type] ?? p.house_type;

  if (variant === "row") {
    return (
      <Link to="/property/$id" params={{ id: p.id }} className="group block">
        <article className="flex gap-4 items-start">
          <div className="h-24 w-32 shrink-0 overflow-hidden rounded-lg bg-muted">
            {p.cover_image_url ? (
              <LazyImg src={p.cover_image_url} alt={p.title} className="transition-transform duration-500 group-hover:scale-105" />
            ) : (
              <div className="h-full w-full grid place-items-center"><HomeIcon className="h-6 w-6 opacity-30" /></div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <Eyebrow>{estateName}</Eyebrow>
            <div className="mt-1 font-display text-lg leading-tight line-clamp-2 group-hover:text-accent transition-colors">{p.title}</div>
            <div className="mt-1.5 text-sm">
              <span className="font-semibold">{formatKES(p.rent_kes)}</span>
              <span className="text-muted-foreground">/mo · {typeLabel}</span>
            </div>
          </div>
        </article>
      </Link>
    );
  }

  return (
    <Link to="/property/$id" params={{ id: p.id }} className="group block h-full">
      <Card className="glass hover-lift overflow-hidden h-full border-0 bg-transparent">
        <div className="relative aspect-[4/3] bg-muted overflow-hidden rounded-t-[20px]">
          {p.cover_image_url ? (
            <LazyImg src={p.cover_image_url} alt={p.title} className="group-hover:scale-105 transition-transform duration-500" />
          ) : (
            <div className="h-full w-full grid place-items-center text-muted-foreground">
              <HomeIcon className="h-10 w-10 opacity-40" />
            </div>
          )}
          {p.verification_status === "verified" && (
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full glass-strong px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider">
              <ShieldCheck className="h-3 w-3 text-accent" /> NHH Verified
            </span>
          )}
          <FavoriteButton propertyId={p.id} className="absolute right-3 top-3" />
        </div>
        <CardContent className="p-4">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            {estateName}, Nyeri
          </div>
          <h3 className="mt-1 font-display text-lg leading-tight line-clamp-1 group-hover:text-accent transition-colors">
            {p.title}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" />{p.bedrooms ?? 0}</span>
            {p.bathrooms != null && <span className="inline-flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{p.bathrooms}</span>}
            {p.has_parking && <span className="inline-flex items-center gap-1"><Car className="h-3.5 w-3.5" />Parking</span>}
            {p.status === "available" && (
              <span className="inline-flex items-center gap-1 text-success"><span className="h-1.5 w-1.5 rounded-full bg-success" />Available</span>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="font-display font-semibold text-primary">
              {formatKES(p.rent_kes)}
              <span className="text-xs text-muted-foreground font-normal">/mo</span>
            </span>
            <Badge variant="secondary" className="rounded-full backdrop-blur-md bg-accent/10 text-accent border border-accent/20">{typeLabel}</Badge>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

/* ─── Empty state ───────────────────────────────────────────────── */

export function EmptyState({
  icon: Icon = HomeIcon,
  title,
  description,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card className="glass border-0 bg-transparent">
      <CardContent className="py-16 text-center">
        <Icon className="mx-auto h-10 w-10 opacity-40 mb-4" />
        <div className="font-display text-xl">{title}</div>
        {description && <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">{description}</p>}
        {action && <div className="mt-6">{action}</div>}
      </CardContent>
    </Card>
  );
}

export { ArrowUpRight };
