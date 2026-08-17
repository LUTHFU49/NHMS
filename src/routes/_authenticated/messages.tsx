import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { MessageCircle, Send, Search, ArrowLeft, CheckCheck, Home as HomeIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/messages")({
  head: () => ({ meta: [{ title: "Messages — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: MessagesPage,
});

type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  property_id: string | null;
  booking_id: string | null;
  body: string;
  read_at: string | null;
  created_at: string;
};

type Profile = { id: string; full_name: string; avatar_url: string | null };
type Property = { id: string; title: string; cover_image_url: string | null };

type Conversation = {
  otherId: string;
  last: Message;
  property: Property | null;
  profile: Profile | null;
  unread: number;
};

const db = supabase as any;

function MessagesPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(() => new URLSearchParams(window.location.search).get("with"));
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");

  const messagesQuery = useQuery<Message[]>({
    enabled: !!user,
    queryKey: ["messages", user?.id],
    queryFn: async () => {
      const { data, error } = await db.from("messages").select("id,sender_id,recipient_id,property_id,booking_id,body,read_at,created_at").order("created_at", { ascending: true }).limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });

  const profilesQuery = useQuery<Profile[]>({
    enabled: !!user && !!messagesQuery.data?.length,
    queryKey: ["message-profiles", user?.id, messagesQuery.data?.map((m) => m.sender_id + m.recipient_id).join(",")],
    queryFn: async () => {
      const ids = Array.from(new Set((messagesQuery.data ?? []).flatMap((m) => [m.sender_id, m.recipient_id]).filter((id) => id !== user!.id)));
      if (!ids.length) return [];
      const { data, error } = await supabase.from("profiles").select("id,full_name,avatar_url").in("id", ids);
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });

  const propertyIds = useMemo(() => Array.from(new Set((messagesQuery.data ?? []).map((m) => m.property_id).filter(Boolean))) as string[], [messagesQuery.data]);
  const propertiesQuery = useQuery<Property[]>({
    enabled: propertyIds.length > 0,
    queryKey: ["message-properties", propertyIds.join(",")],
    queryFn: async () => {
      const { data, error } = await supabase.from("properties").select("id,title,cover_image_url").in("id", propertyIds);
      if (error) throw error;
      return (data ?? []) as Property[];
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel(`nhhms-messages-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `sender_id=eq.${user.id}` }, () => qc.invalidateQueries({ queryKey: ["messages", user.id] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `recipient_id=eq.${user.id}` }, () => qc.invalidateQueries({ queryKey: ["messages", user.id] }))
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user?.id, qc]);

  const conversations = useMemo<Conversation[]>(() => {
    const profileMap = new Map((profilesQuery.data ?? []).map((p) => [p.id, p]));
    const propertyMap = new Map((propertiesQuery.data ?? []).map((p) => [p.id, p]));
    const map = new Map<string, Conversation>();
    for (const m of messagesQuery.data ?? []) {
      const otherId = m.sender_id === user?.id ? m.recipient_id : m.sender_id;
      const existing = map.get(otherId);
      const next: Conversation = {
        otherId,
        last: m,
        profile: profileMap.get(otherId) ?? null,
        property: m.property_id ? propertyMap.get(m.property_id) ?? null : existing?.property ?? null,
        unread: (existing?.unread ?? 0) + (m.recipient_id === user?.id && !m.read_at ? 1 : 0),
      };
      map.set(otherId, next);
    }
    return Array.from(map.values()).sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
  }, [messagesQuery.data, profilesQuery.data, propertiesQuery.data, user?.id]);

  const filtered = conversations.filter((c) => (c.profile?.full_name ?? c.otherId).toLowerCase().includes(search.toLowerCase()) || (c.property?.title ?? "").toLowerCase().includes(search.toLowerCase()));
  const active = activeId ? conversations.find((c) => c.otherId === activeId) : filtered[0];
  const activeMessages = (messagesQuery.data ?? []).filter((m) => active && (m.sender_id === active.otherId || m.recipient_id === active.otherId));

  useEffect(() => {
    if (!active && filtered[0]) setActiveId(filtered[0].otherId);
  }, [active, filtered]);

  const send = useMutation({
    mutationFn: async () => {
      if (!user || !activeId || !draft.trim()) return;
      const propertyId = active?.property?.id ?? activeMessages.find((m) => m.property_id)?.property_id ?? null;
      const bookingId = activeMessages.find((m) => m.booking_id)?.booking_id ?? null;
      const { error } = await db.from("messages").insert({ sender_id: user.id, recipient_id: activeId, property_id: propertyId, booking_id: bookingId, body: draft.trim() });
      if (error) throw error;
    },
    onSuccess: () => { setDraft(""); void qc.invalidateQueries({ queryKey: ["messages", user?.id] }); },
  });

  useEffect(() => {
    if (!user || !activeId) return;
    const unread = activeMessages.filter((m) => m.recipient_id === user.id && !m.read_at).map((m) => m.id);
    if (!unread.length) return;
    void db.from("messages").update({ read_at: new Date().toISOString() }).in("id", unread).eq("recipient_id", user.id);
    void qc.invalidateQueries({ queryKey: ["messages", user.id] });
  }, [activeId, activeMessages.length, user?.id]);

  return <div className="min-h-screen bg-background"><SiteHeader /><main className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10">
    <div className="mb-6"><div className="text-[11px] font-semibold uppercase tracking-[.22em] text-primary">Real-time conversations</div><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Messages</h1><p className="mt-2 text-muted-foreground">Talk directly with landlords about properties and viewing requests.</p></div>
    <Card className="overflow-hidden rounded-[28px] border-border/70 shadow-sm"><CardContent className="grid min-h-[620px] p-0 md:grid-cols-[330px_1fr]">
      <aside className={cn("border-b border-border md:border-b-0 md:border-r", active && "hidden md:block")}>
        <div className="border-b p-4"><div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search conversations" className="pl-9 rounded-xl" /></div></div>
        <div className="max-h-[540px] overflow-y-auto p-2">
          {messagesQuery.isLoading ? <div className="space-y-2 p-2">{[1,2,3,4].map((x) => <div key={x} className="h-16 animate-pulse rounded-2xl bg-muted" />)}</div> : filtered.length ? filtered.map((c) => <button key={c.otherId} onClick={() => setActiveId(c.otherId)} className={cn("flex w-full items-start gap-3 rounded-2xl p-3 text-left transition hover:bg-muted", active?.otherId === c.otherId && "bg-primary/8") }>
            <Avatar name={c.profile?.full_name ?? "User"} url={c.profile?.avatar_url} /><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><span className="truncate text-sm font-semibold">{c.profile?.full_name || "NHHMS user"}</span>{c.unread > 0 && <Badge className="rounded-full bg-primary px-2 text-[10px]">{c.unread}</Badge>}</div>{c.property && <div className="truncate text-xs text-primary">{c.property.title}</div>}<div className="mt-1 truncate text-xs text-muted-foreground">{c.last.body}</div></div>
          </button>) : <div className="p-8 text-center"><MessageCircle className="mx-auto h-8 w-8 text-muted-foreground/50" /><p className="mt-3 font-medium">No conversations yet</p><p className="mt-1 text-xs text-muted-foreground">Open a property and start a conversation with its landlord.</p><Button asChild size="sm" className="mt-4"><Link to="/browse">Browse homes</Link></Button></div>}
        </div>
      </aside>
      <section className={cn("flex min-h-[620px] flex-col", !active && "hidden md:flex")}>
        {active ? <>
          <div className="flex items-center gap-3 border-b p-4"><Button variant="ghost" size="icon" className="md:hidden" onClick={() => setActiveId(null)} aria-label="Back to conversations"><ArrowLeft className="h-4 w-4" /></Button><Avatar name={active.profile?.full_name ?? "NHHMS user"} url={active.profile?.avatar_url} /><div className="min-w-0 flex-1"><div className="font-semibold">{active.profile?.full_name || "NHHMS user"}</div>{active.property ? <Link to="/property/$id" params={{ id: active.property.id }} className="text-xs text-primary hover:underline">{active.property.title}</Link> : <span className="text-xs text-muted-foreground">NHHMS conversation</span>}</div></div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-4 sm:p-6">{activeMessages.length ? activeMessages.map((m) => <div key={m.id} className={cn("flex", m.sender_id === user?.id ? "justify-end" : "justify-start")}><div className={cn("max-w-[82%] rounded-2xl px-4 py-3 text-sm shadow-sm", m.sender_id === user?.id ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-background border border-border/60")}><p className="whitespace-pre-wrap break-words">{m.body}</p><div className={cn("mt-1 flex items-center justify-end gap-1 text-[10px]", m.sender_id === user?.id ? "text-primary-foreground/70" : "text-muted-foreground")}><span>{new Date(m.created_at).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}</span>{m.sender_id === user?.id && <CheckCheck className="h-3 w-3" />}</div></div></div>) : <div className="m-auto max-w-sm text-center"><MessageCircle className="mx-auto h-10 w-10 text-muted-foreground/40" /><p className="mt-3 font-semibold">Start the conversation</p><p className="mt-1 text-sm text-muted-foreground">Ask about availability, viewing times or property details.</p></div>}</div>
          <form onSubmit={(e) => { e.preventDefault(); if (!send.isPending && draft.trim()) send.mutate(); }} className="border-t bg-background p-3 sm:p-4"><div className="flex items-end gap-2"><Textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} rows={2} placeholder="Write a message..." className="min-h-12 resize-none rounded-2xl" /><Button type="submit" size="icon" className="h-12 w-12 shrink-0 rounded-2xl" disabled={send.isPending || !draft.trim()} aria-label="Send message"><Send className="h-4 w-4" /></Button></div>{send.isError && <p className="mt-2 text-xs text-destructive">{(send.error as Error).message}</p>}</form>
        </> : <div className="grid flex-1 place-items-center p-8 text-center"><div><MessageCircle className="mx-auto h-12 w-12 text-muted-foreground/40" /><h2 className="mt-4 text-lg font-semibold">Select a conversation</h2><p className="mt-1 text-sm text-muted-foreground">Your property conversations will appear here.</p></div></div>}
      </section>
    </CardContent></Card>
  </main><SiteFooter /></div>;
}

function Avatar({ name, url }: { name: string; url?: string | null }) { return url ? <img src={url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" /> : <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{name.trim().slice(0,1).toUpperCase()}</div>; }
