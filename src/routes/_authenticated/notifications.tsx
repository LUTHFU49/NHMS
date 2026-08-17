import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Check, Trash2 } from "lucide-react";
import { PageShell, Container, EmptyState, SectionHeader } from "@/components/nhhms/ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useNotifications } from "@/hooks/use-notifications";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Nyeri Home Hub" },
      { name: "description", content: "Viewing requests, payments and listing updates." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { items, unread, isLoading, markRead, markAllRead, remove } = useNotifications();

  return (
    <PageShell>
      <Container size="5xl" className="py-10">
        <SectionHeader
          eyebrow={unread > 0 ? `${unread} unread` : "All caught up"}
          title="Notifications"
          action={
            unread > 0 ? (
              <Button variant="outline" size="sm" onClick={() => markAllRead.mutate()} disabled={markAllRead.isPending}>
                <Check className="h-4 w-4" /> Mark all read
              </Button>
            ) : undefined
          }
        />
        <div className="mt-8 space-y-3">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 rounded-[20px] glass animate-pulse" />)
          ) : items.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="Nothing here yet"
              description="You'll be notified about viewing requests, approvals, payments and newly verified homes."
              action={
                <Button asChild>
                  <Link to="/browse">Browse homes</Link>
                </Button>
              }
            />
          ) : (
            items.map((n) => (
              <Card key={n.id} className={cn("glass border-0 bg-transparent", !n.read_at && "ring-1 ring-accent/30")}>
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent/10 text-accent">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{n.title}</span>
                      {!n.read_at && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-label="Unread" />}
                    </div>
                    {n.body && <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>}
                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      <time dateTime={n.created_at}>{new Date(n.created_at).toLocaleString("en-KE")}</time>
                      {n.link && (
                        <a href={n.link} className="text-accent hover:underline">
                          View
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {!n.read_at && (
                      <Button variant="ghost" size="icon" aria-label="Mark as read" onClick={() => markRead.mutate(n.id)}>
                        <Check className="h-4 w-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" aria-label="Delete notification" onClick={() => remove.mutate(n.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </Container>
    </PageShell>
  );
}
