import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;
const MAX_BYTES = 5 * 1024 * 1024;

/** Pick a photo from the device, upload it to storage and return a durable URL. */
export function ImageUpload({
  value,
  onChange,
  label = "Photo",
  className,
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file.");
    if (file.size > MAX_BYTES) return toast.error("Image is too large — please keep it under 5 MB.");

    setBusy(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth.user?.id;
      if (!uid) throw new Error("Please sign in again to upload photos.");

      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${uid}/${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("property-images")
        .upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type });
      if (upErr) throw upErr;

      const { data: signed, error: signErr } = await supabase.storage
        .from("property-images")
        .createSignedUrl(path, TEN_YEARS);
      if (signErr) throw signErr;

      onChange(signed.signedUrl);
      toast.success("Photo uploaded.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label={`Upload ${label.toLowerCase()}`}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
        }}
      />

      {value ? (
        <div className="relative overflow-hidden rounded-[16px] border border-border/60">
          <img src={value} alt="Selected property photo" className="h-40 w-full object-cover" loading="lazy" />
          <Button
            type="button"
            size="icon"
            variant="secondary"
            aria-label="Remove photo"
            className="absolute right-2 top-2 h-8 w-8"
            onClick={() => onChange("")}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex h-32 w-full flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed border-border/70 bg-muted/30 text-sm text-muted-foreground transition-colors hover:border-accent/60 hover:text-foreground disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          <span>{busy ? "Uploading…" : "Choose a photo from your device"}</span>
          <span className="text-xs">JPG or PNG, up to 5 MB</span>
        </button>
      )}

      {value && (
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? "Uploading…" : "Replace photo"}
        </Button>
      )}
    </div>
  );
}
