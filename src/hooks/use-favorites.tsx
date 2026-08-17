import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

/** Database-backed favorites for the signed-in user. */
export function useFavorites() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: ids = [], isLoading } = useQuery({
    queryKey: ["favorites", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("favorites").select("property_id").eq("user_id", user!.id);
      if (error) throw error;
      return data.map((r) => r.property_id);
    },
  });

  const toggle = useMutation({
    mutationFn: async (propertyId: string) => {
      if (!user) throw new Error("Sign in to save homes");
      if (ids.includes(propertyId)) {
        const { error } = await supabase.from("favorites").delete().eq("property_id", propertyId).eq("user_id", user.id);
        if (error) throw error;
        return "removed" as const;
      }
      const { error } = await supabase.from("favorites").insert({ property_id: propertyId, user_id: user.id });
      if (error) throw error;
      return "added" as const;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["favorites"] }),
  });

  return {
    ids,
    isLoading,
    isFavorite: (id: string) => ids.includes(id),
    toggle,
    signedIn: !!user,
  };
}
