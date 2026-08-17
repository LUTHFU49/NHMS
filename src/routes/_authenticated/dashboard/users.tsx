import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, ShieldCheck, Users, Building2, Star, ArrowRight, RefreshCw, UserRound, Ban, UserCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/dashboard/users")({
  head: () => ({ meta: [{ title: "Users & Content — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: UsersContent,
});

type UserRow = {
  id: string;
  full_name: string;
  phone: string | null;
  created_at: string;
  roles: string[];
  landlordVerified: boolean;
  propertyCount: number;
  account_status: string;
  status_reason: string | null;
};

function UsersContent() {
  const { isAdmin, loading } = useAuth();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");

  const users = useQuery({
    enabled: !loading && isAdmin(),
    queryKey: ["admin-user-content"],
    queryFn: async (): Promise<UserRow[]> => {
      const [{ data: profiles, error: profileError }, { data: roles, error: roleError }, { data: landlords, error: landlordError }, { data: properties, error: propertyError }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, phone, created_at, account_status, status_reason").order("created_at", { ascending: false }).limit(500),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("landlords").select("user_id, verified"),
        supabase.from("properties").select("landlord_id").is("deleted_at", null),
      ]);
      if (profileError) throw profileError;
      if (roleError) throw roleError;
      if (landlordError) throw landlordError;
      if (propertyError) throw propertyError;

      const roleMap = new Map<string, string[]>();
      for (const r of roles ?? []) {
        const list = roleMap.get(r.user_id) ?? [];
        list.push(String(r.role));
        roleMap.set(r.user_id, list);
      }
      const verifiedMap = new Map((landlords ?? []).map((l) => [l.user_id, Boolean(l.verified)]));
      const propertyMap = new Map<string, number>();
      for (const p of properties ?? []) propertyMap.set(p.landlord_id, (propertyMap.get(p.landlord_id) ?? 0) + 1);

      return (profiles ?? []).map((p) => ({
        ...p,
        roles: roleMap.get(p.id) ?? [],
        landlordVerified: verifiedMap.get(p.id) ?? false,
        propertyCount: propertyMap.get(p.id) ?? 0,
      }));
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users.data ?? []).filter((u) => {
      const matchesSearch = !q || `${u.full_name} ${u.phone ?? ""} ${u.id}`.toLowerCase().includes(q);
      const matchesRole = role === "all" || u.roles.includes(role);
      return matchesSearch && matchesRole;
    });
  }, [users.data, search, role]);

  const setAccountStatus = async (userId: string, status: "active" | "suspended") => {
    const reason = status === "suspended" ? window.prompt("Reason for suspension (optional):") : null;
    if (status === "suspended" && reason === null) return;
    const { error } = await supabase.rpc("admin_set_account_status", {
      target_user_id: userId,
      new_status: status,
      reason,
    });
    if (error) {
      window.alert(error.message);
      return;
    }
    await users.refetch();
  };

  if (loading) return <div className="min-h-screen"><SiteHeader /><main className="mx-auto max-w-6xl px-4 py-16">Loading…</main></div>;
  if (!isAdmin()) return <div className="min-h-screen"><SiteHeader /><main className="mx-auto max-w-lg px-4 py-20 text-center"><h1 className="text-2xl font-semibold">Admin access required</h1><p className="mt-2 text-sm text-muted-foreground">This workspace is restricted to NHHMS administrators.</p></main><SiteFooter /></div>;

  const roleCounts = (users.data ?? []).reduce<Record<string, number>>((acc, u) => { for (const r of u.roles) acc[r] = (acc[r] ?? 0) + 1; return acc; }, {});

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5 text-primary" />Admin workspace</div>
            <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">Users & content</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">Search the NHHMS user base, inspect roles, landlord verification and listing activity from one place.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => users.refetch()}><RefreshCw className="h-4 w-4" />Refresh</Button>
            <Button asChild variant="outline"><Link to="/dashboard/admin">Verification center</Link></Button>
            <Button asChild><Link to="/dashboard/operations">Operations <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <Metric icon={Users} label="Profiles" value={users.data?.length ?? "—"} />
          <Metric icon={Building2} label="Landlords" value={roleCounts.landlord ?? 0} />
          <Metric icon={UserRound} label="House hunters" value={roleCounts.house_hunter ?? 0} />
          <Metric icon={ShieldCheck} label="Verified landlords" value={(users.data ?? []).filter((u) => u.landlordVerified).length} />
          <Metric icon={Star} label="Auditors" value={roleCounts.auditor ?? 0} />
        </div>

        <Card className="mt-8">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, phone or user ID…" className="h-11 w-full rounded-xl border bg-background pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <select value={role} onChange={(e) => setRole(e.target.value)} className="h-11 rounded-xl border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20">
                <option value="all">All roles</option>
                <option value="landlord">Landlords</option>
                <option value="house_hunter">House hunters</option>
                <option value="tenant">Tenants</option>
                <option value="regional_admin">Regional admins</option>
                <option value="super_admin">Super admins</option>
                <option value="auditor">Auditors</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 overflow-hidden rounded-2xl border bg-card">
          <div className="hidden md:grid grid-cols-[1.5fr_1fr_.7fr_.8fr_.9fr] gap-4 border-b px-5 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <span>User</span><span>Roles</span><span>Listings</span><span>Trust</span><span>Status</span>
          </div>
          <div className="divide-y">
            {users.isLoading && <div className="p-10 text-center text-sm text-muted-foreground">Loading users…</div>}
            {!users.isLoading && users.isError && <div className="p-10 text-center text-sm text-destructive">Unable to load users. Check your admin database policies and try again.</div>}
            {!users.isLoading && !users.isError && filtered.map((u) => (
              <div key={u.id} className="grid md:grid-cols-[1.5fr_1fr_.7fr_.8fr_.9fr] gap-4 px-5 py-4 items-center">
                <div className="min-w-0"><div className="font-medium truncate">{u.full_name || "Unnamed user"}</div><div className="text-xs text-muted-foreground truncate">{u.phone || "No phone"} · Joined {new Date(u.created_at).toLocaleDateString()}</div></div>
                <div className="flex flex-wrap gap-1.5">{u.roles.length ? u.roles.map((r) => <Badge key={r} variant="outline" className="capitalize">{r.replace("_", " ")}</Badge>) : <Badge variant="outline">No role</Badge>}</div>
                <div className="text-sm"><span className="font-semibold">{u.propertyCount}</span> <span className="text-muted-foreground">properties</span></div>
                <div>{u.landlordVerified ? <Badge><ShieldCheck className="h-3 w-3" /> Verified landlord</Badge> : u.roles.includes("landlord") ? <Badge variant="outline">Awaiting verification</Badge> : <span className="text-xs text-muted-foreground">—</span>}</div>
                <div className="flex items-center gap-2">
                  {u.account_status === "suspended" ? <Badge variant="destructive"><Ban className="h-3 w-3" /> Suspended</Badge> : <Badge variant="outline"><UserCheck className="h-3 w-3" /> Active</Badge>}
                  {!u.roles.includes("super_admin") && <Button size="sm" variant="ghost" onClick={() => setAccountStatus(u.id, u.account_status === "suspended" ? "active" : "suspended")}>
                    {u.account_status === "suspended" ? "Reactivate" : "Suspend"}
                  </Button>}
                </div>
              </div>
            ))}
            {!users.isLoading && !users.isError && filtered.length === 0 && <div className="p-12 text-center"><Users className="mx-auto h-8 w-8 text-muted-foreground/50" /><p className="mt-3 font-medium">No users found</p><p className="mt-1 text-sm text-muted-foreground">Try a different name, phone number or role.</p></div>}
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <AdminLink title="Verification center" text="Approve or reject properties and landlord verification." to="/dashboard/admin" />
          <AdminLink title="Properties & bookings" text="Review listing activity and viewing workflows." to="/dashboard/properties" />
          <AdminLink title="Audit log" text="Inspect privileged platform activity." to="/dashboard/audit" />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: any; label: string; value: number | string }) {
  return <Card><CardContent className="p-4 sm:p-5"><Icon className="h-5 w-5 text-primary" /><div className="mt-3 text-2xl font-semibold tracking-tight">{value}</div><div className="text-xs text-muted-foreground mt-1">{label}</div></CardContent></Card>;
}

function AdminLink({ title, text, to }: { title: string; text: string; to: string }) {
  return <Link to={to as any} className="group"><Card className="h-full transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)]"><CardContent className="p-5"><div className="flex items-center justify-between"><h3 className="font-semibold">{title}</h3><ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></div><p className="mt-2 text-sm text-muted-foreground">{text}</p></CardContent></Card></Link>;
}
