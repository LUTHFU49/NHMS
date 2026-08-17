import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageShell, Container, PropertyCard, EmptyState, SectionHeader } from "@/components/nhhms/ui";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/favorites")({
  head: () => ({
    meta: [
      { title: "Saved homes — Nyeri Home Hub" },
      { name: "description", content: "The verified Nyeri rentals you have saved." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["favorites-detail"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favorites")
        .select(
          "property_id, created_at, properties!inner(id, title, rent_kes, bedrooms, bathrooms, house_type, cover_image_url, has_parking, verification_status, status, estates(name))",
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <PageShell>
      <Container className="py-10">
        <SectionHeader eyebrow="Your shortlist" title="Saved homes" />
        <div className="mt-8">
          {isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-[20px] glass h-72 animate-pulse" />
              ))}
            </div>
          ) : data && data.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {data.map((f) => (
                <PropertyCard key={f.property_id} property={f.properties} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Heart}
              title="No saved homes yet"
              description="Tap the heart on any listing to keep it here for later."
              action={
                <Button asChild>
                  <Link to="/browse">Browse verified homes</Link>
                </Button>
              }
            />
          )}
        </div>
      </Container>
    </PageShell>
  );
}
