import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader, SiteFooter } from "@/components/nhhms/SiteHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Home, ShieldCheck, Users, Building2, Calendar, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({ meta: [{ title: "Dashboard — NHHMS" }, { name: "robots", content: "noindex" }] }),
  component: DashHome,
});

function DashHome() {
  const { user, roles, isAdmin, hasRole, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (isAdmin()) navigate({ to: "/dashboard/admin", replace: true });
    else if (hasRole("landlord")) navigate({ to: "/dashboard/landlord", replace: true });
    else if (hasRole("house_hunter")) navigate({ to: "/dashboard/hunter", replace: true });
  }, [loading, isAdmin, hasRole, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome{user?.email ? `, ${user.email.split("@")[0]}` : ""}</h1>
        <p className="mt-1 text-muted-foreground">Choose what you'd like to do on NHHMS.</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Link to="/messages"><Card className="hover:shadow-[var(--shadow-elevated)] transition h-full"><CardContent className="p-6">
            <MessageCircle className="h-6 w-6 text-primary" />
            <h3 className="mt-3 font-semibold">Messages</h3>
            <p className="text-sm text-muted-foreground mt-1">Chat with landlords about properties and viewings in real time.</p>
          </CardContent></Card></Link>
          <Link to="/dashboard/bookings"><Card className="hover:shadow-[var(--shadow-elevated)] transition h-full"><CardContent className="p-6">
            <Calendar className="h-6 w-6 text-primary" />
            <h3 className="mt-3 font-semibold">My bookings</h3>
            <p className="text-sm text-muted-foreground mt-1">Track viewing requests and their status.</p>
          </CardContent></Card></Link>
          <Link to="/dashboard/landlord"><Card className="hover:shadow-[var(--shadow-elevated)] transition h-full"><CardContent className="p-6">
            <Building2 className="h-6 w-6 text-primary" />
            <h3 className="mt-3 font-semibold">List a property</h3>
            <p className="text-sm text-muted-foreground mt-1">Become a landlord and submit properties for verification.</p>
          </CardContent></Card></Link>
          <Link to="/browse"><Card className="hover:shadow-[var(--shadow-elevated)] transition h-full"><CardContent className="p-6">
            <Home className="h-6 w-6 text-primary" />
            <h3 className="mt-3 font-semibold">Browse listings</h3>
            <p className="text-sm text-muted-foreground mt-1">Find verified houses across Nyeri County.</p>
          </CardContent></Card></Link>
        </div>

        <div className="mt-8 text-xs text-muted-foreground">Your roles: {roles.length === 0 ? "Tenant" : roles.map(r => r.replace("_", " ")).join(", ")}</div>
      </div>
      <SiteFooter />
    </div>
  );
}
