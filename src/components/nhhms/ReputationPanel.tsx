import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, Star, MessageCircle, CalendarCheck2, Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const reviewsTable = () => (supabase as any).from("property_reviews");

type ReputationPanelProps = {
  propertyId: string;
  landlordId?: string | null;
  propertyVerified?: boolean;
  landlordVerified?: boolean;
  compact?: boolean;
};

export function ReputationPanel({ propertyId, landlordId, propertyVerified, landlordVerified, compact = false }: ReputationPanelProps) {
  const { data } = useQuery({
    queryKey: ["property-reputation", propertyId, landlordId],
    queryFn: async () => {
      const reviewsResult = await reviewsTable().select("rating").eq("property_id", propertyId);
      if (reviewsResult.error) throw reviewsResult.error;
      let bookings: { status: string; property_id: string }[] = [];
      if (landlordId) {
        const propsResult = await supabase.from("properties").select("id").eq("landlord_id", landlordId);
        if (propsResult.error) throw propsResult.error;
        const ids = (propsResult.data ?? []).map((row) => row.id);
        if (ids.length) {
          const bookingsResult = await supabase.from("bookings").select("status, property_id").in("property_id", ids);
          if (bookingsResult.error) throw bookingsResult.error;
          bookings = (bookingsResult.data ?? []) as { status: string; property_id: string }[];
        }
      }
      const reviews = (reviewsResult.data ?? []) as { rating: number }[];
      const average = reviews.length ? reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length : 0;
      const responded = bookings.filter((b) => !["requested", "pending"].includes(String(b.status).toLowerCase())).length;
      const responseRate = bookings.length ? Math.round((responded / bookings.length) * 100) : null;
      const completed = bookings.filter((b) => String(b.status).toLowerCase() === "completed").length;
      const completionRate = bookings.length ? Math.round((completed / bookings.length) * 100) : null;
      const score = Math.round(
        (propertyVerified ? 25 : 0) +
        (landlordVerified ? 25 : 0) +
        (average ? (average / 5) * 30 : 0) +
        (responseRate == null ? 0 : (responseRate / 100) * 10) +
        (completionRate == null ? 0 : (completionRate / 100) * 10),
      );
      return { average, count: reviews.length, responseRate, completionRate, score };
    },
  });

  const signals = [
    propertyVerified ? { icon: ShieldCheck, label: "Verified property", tone: "success" } : null,
    landlordVerified ? { icon: ShieldCheck, label: "Verified landlord", tone: "success" } : null,
    data?.average ? { icon: Star, label: `${data.average.toFixed(1)}/5 rating`, tone: "warning" } : null,
    data?.responseRate != null && data.responseRate >= 80 ? { icon: Zap, label: `${data.responseRate}% response rate`, tone: "primary" } : null,
  ].filter(Boolean) as { icon: typeof ShieldCheck; label: string; tone: string }[];

  return (
    <Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-primary/[0.06] via-card to-card">
      <CardContent className={compact ? "p-4" : "p-5 sm:p-6"}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">NHHMS reputation</div>
            <h3 className="mt-1 text-lg font-semibold">Trust signals at a glance</h3>
          </div>
          {data?.score ? (
            <div className="text-right shrink-0">
              <div className="text-2xl font-semibold text-primary">{data.score}<span className="text-sm text-muted-foreground">/100</span></div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Trust score</div>
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {signals.map(({ icon: Icon, label, tone }) => (
            <Badge key={label} variant="outline" className={tone === "success" ? "border-success/20 bg-success/10 text-success" : tone === "warning" ? "border-warning/20 bg-warning/10 text-warning-foreground" : "border-primary/20 bg-primary/10 text-primary"}>
              <Icon className="mr-1 h-3.5 w-3.5" />{label}
            </Badge>
          ))}
          {!signals.length && <span className="text-sm text-muted-foreground">Reputation data will build as verified activity and reviews are recorded.</span>}
        </div>

        {!compact && (
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-border/70 pt-4">
            <Metric icon={Star} label="Rating" value={data?.average ? data.average.toFixed(1) : "—"} suffix={data?.count ? ` · ${data.count}` : ""} />
            <Metric icon={MessageCircle} label="Response" value={data?.responseRate != null ? `${data.responseRate}%` : "—"} />
            <Metric icon={CalendarCheck2} label="Completed" value={data?.completionRate != null ? `${data.completionRate}%` : "—"} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Metric({ icon: Icon, label, value, suffix = "" }: { icon: typeof Star; label: string; value: string; suffix?: string }) {
  return (
    <div>
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground"><Icon className="h-3 w-3" />{label}</div>
      <div className="mt-1 font-semibold">{value}<span className="text-xs font-normal text-muted-foreground">{suffix}</span></div>
    </div>
  );
}
