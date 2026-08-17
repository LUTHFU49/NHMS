import { useCallback, useState } from "react";

const KEY = "nhhms:recently-viewed";
const MAX = 8;

export function useRecentlyViewed() {
  const [ids, setIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
    } catch { return []; }
  });

  const add = useCallback((id: string) => {
    setIds((current) => {
      const next = [id, ...current.filter((x) => x !== id)].slice(0, MAX);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setIds([]);
    try { localStorage.removeItem(KEY); } catch {}
  }, []);

  return { ids, add, clear };
}
