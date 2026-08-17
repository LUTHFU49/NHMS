import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/estates")({
  head: () => ({
    meta: [
      { title: "Estates in Nyeri County — NHHMS" },
      { name: "description", content: "Explore Nyeri County estates covered by NHHMS: King'ong'o, Ruring'u, Majengo, Skuta, Kamakwa, Nyeri Town, and more." },
      { property: "og:title", content: "Estates in Nyeri County — NHHMS" },
      { property: "og:description", content: "Explore Nyeri County estates covered by NHHMS." },
    ],
  }),
  component: EstatesPage,
});

function EstatesPage() {
  const { data: estates } = useQuery({
    queryKey: ["estates-full"],
    queryFn: async () => (await supabase.from("estates").select("*").eq("is_active", true).order("name")).data ?? [],
  });

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <h1 className="text-4xl font-semibold tracking-tight">Estates in Nyeri County</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">Every listing on NHHMS belongs to a registered Nyeri estate. Pick one to browse verified rentals in that neighborhood.</p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {estates?.map((e) => (
            <Link key={e.id} to="/browse" search={{ estate: e.slug }}>
              <Card className="hover:shadow-[var(--shadow-elevated)] transition-shadow h-full">
                <CardContent className="p-6">
                  <div className="flex items-center gap-1.5 text-xs uppercase tracking-widest text-muted-foreground"><MapPin className="h-3 w-3" />{e.county}</div>
                  <h3 className="mt-2 text-xl font-semibold">{e.name}</h3>
                  {e.description && <p className="mt-2 text-sm text-muted-foreground">{e.description}</p>}
                  <div className="mt-4 text-sm text-primary">Browse listings →</div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
