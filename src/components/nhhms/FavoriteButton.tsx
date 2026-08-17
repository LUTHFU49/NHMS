import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useFavorites } from "@/hooks/use-favorites";

export function FavoriteButton({
  propertyId,
  className,
  size = "sm",
}: {
  propertyId: string;
  className?: string;
  size?: "sm" | "lg";
}) {
  const { isFavorite, toggle, signedIn } = useFavorites();
  const navigate = useNavigate();
  const active = isFavorite(propertyId);

  return (
    <button
      type="button"
      aria-label={active ? "Remove from saved homes" : "Save this home"}
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!signedIn) {
          toast.info("Sign in to save homes");
          navigate({ to: "/auth", search: { next: "/favorites" } });
          return;
        }
        toggle.mutate(propertyId, {
          onSuccess: (r) => toast.success(r === "added" ? "Saved to your homes" : "Removed from saved homes"),
          onError: (err: Error) => toast.error(err.message),
        });
      }}
      className={cn(
        "grid place-items-center rounded-full glass-strong transition-all duration-300 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        size === "lg" ? "h-11 w-11" : "h-9 w-9",
        className,
      )}
    >
      <Heart
        className={cn(
          size === "lg" ? "h-5 w-5" : "h-4 w-4",
          active ? "fill-destructive text-destructive" : "text-foreground/70",
        )}
      />
    </button>
  );
}
