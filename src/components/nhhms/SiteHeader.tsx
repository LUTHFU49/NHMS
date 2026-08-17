import { Link, useNavigate } from "@tanstack/react-router";
import { Home, LogOut, LayoutDashboard, Search, Sun, Moon, Heart, Bell, Menu, X, PlusCircle, MessageCircle } from "lucide-react";
import { useState, type ReactNode, type ComponentType } from "react";
import { useNotifications } from "@/hooks/use-notifications";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { Button } from "@/components/ui/button";

function NotificationBell() {
  const { unread } = useNotifications();
  return <Button asChild variant="ghost" size="icon" aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"} className="relative h-10 w-10 rounded-full">
    <Link to="/notifications"><Bell className="h-4 w-4" />{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-blue-600 px-1 text-[9px] font-semibold text-white">{unread > 9 ? "9+" : unread}</span>}</Link>
  </Button>;
}

export function SiteHeader() {
  const { user, isAdmin, hasRole } = useAuth();
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const dashPath = isAdmin() ? "/dashboard/admin" : hasRole("landlord") ? "/dashboard/landlord" : hasRole("house_hunter") ? "/dashboard/hunter" : "/dashboard";

  const handleSignOut = async () => { await supabase.auth.signOut(); setOpen(false); navigate({ to: "/", replace: true }); };

  return <>
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-4">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between rounded-[22px] border border-white/30 bg-background/85 px-3 shadow-[0_16px_45px_-28px_rgba(15,23,42,.35)] backdrop-blur-2xl sm:px-5">
        <Link to="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/20"><Home className="h-5 w-5" /></div>
          <div className="leading-none"><div className="font-display text-sm font-semibold tracking-tight sm:text-base">Nyeri Home Hub</div><div className="mt-1 text-[9px] uppercase tracking-[.18em] text-muted-foreground">Verified homes</div></div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/browse">Browse</NavLink>
          <NavLink to="/estates">Estates</NavLink>
          <a href="/#property-map" className="rounded-full px-3.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">Map</a>
          <a href="#how-it-works" className="rounded-full px-3.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">How it works</a>
        </nav>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} className="hidden h-10 w-10 rounded-full sm:inline-flex">{theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button>
          {user ? <><Button asChild variant="ghost" size="icon" className="hidden h-10 w-10 rounded-full sm:inline-flex"><Link to="/favorites" aria-label="Saved homes"><Heart className="h-4 w-4" /></Link></Button><NotificationBell /><Button asChild variant="ghost" size="icon" className="hidden h-10 w-10 rounded-full sm:inline-flex"><Link to="/messages" aria-label="Messages"><MessageCircle className="h-4 w-4" /></Link></Button><Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to={dashPath}><LayoutDashboard className="h-4 w-4" />Dashboard</Link></Button><Button variant="outline" size="sm" onClick={handleSignOut} className="hidden sm:inline-flex"><LogOut className="h-4 w-4" />Sign out</Button></> : <><Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/auth">Sign in</Link></Button><Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/auth"><PlusCircle className="h-4 w-4" />List your property</Link></Button><Button asChild size="sm" className="hidden rounded-full bg-blue-600 text-white hover:bg-blue-700 sm:inline-flex"><Link to="/browse"><Search className="h-4 w-4" />Find a home</Link></Button></>}
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Open menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</Button>
        </div>
      </div>
    </header>

    {open && <div className="fixed inset-x-3 top-[92px] z-40 rounded-[24px] border border-border bg-background/95 p-4 shadow-2xl backdrop-blur-2xl md:hidden">
      <div className="grid gap-1"><MobileLink to="/browse" onClick={() => setOpen(false)} icon={Search}>Browse homes</MobileLink><MobileLink to="/estates" onClick={() => setOpen(false)} icon={Home}>Estates</MobileLink><a href="/#property-map" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-muted"><Search className="h-4 w-4 text-blue-600" />Property map</a>{user && <><MobileLink to="/favorites" onClick={() => setOpen(false)} icon={Heart}>Saved homes</MobileLink><MobileLink to="/notifications" onClick={() => setOpen(false)} icon={Bell}>Notifications</MobileLink><MobileLink to="/messages" onClick={() => setOpen(false)} icon={MessageCircle}>Messages</MobileLink><MobileLink to={dashPath} onClick={() => setOpen(false)} icon={LayoutDashboard}>Dashboard</MobileLink></> }<MobileLink to="/auth" onClick={() => setOpen(false)} icon={user ? LogOut : PlusCircle}>{user ? "Sign out" : "List your property / Sign in"}</MobileLink></div>
      {user && <button onClick={handleSignOut} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"><LogOut className="h-4 w-4" />Sign out</button>}
    </div>}
  </>;
}

function NavLink({ to, children }: { to: "/browse" | "/estates"; children: ReactNode }) { return <Link to={to} className="rounded-full px-3.5 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground" activeProps={{ className: "rounded-full bg-muted px-3.5 py-2 text-sm text-foreground" }}>{children}</Link>; }
function MobileLink({ to, children, onClick, icon: Icon }: { to: any; children: ReactNode; onClick: () => void; icon: ComponentType<{ className?: string }> }) { return <Link to={to} onClick={onClick} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-muted"><Icon className="h-4 w-4 text-blue-600" />{children}</Link>; }

export function SiteFooter() {
  return <footer className="mt-16 px-3 pb-4 sm:px-4"><div className="mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-slate-950 px-6 py-10 text-slate-300 sm:px-10"><div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4"><div className="lg:col-span-2"><div className="flex items-center gap-3 text-white"><div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600"><Home className="h-4 w-4" /></div><span className="font-display font-semibold">Nyeri Home Hub</span></div><p className="mt-4 max-w-md text-sm leading-6 text-slate-400">Nyeri's trusted platform for discovering verified rental homes, connecting with landlords and organizing the house-hunting journey.</p></div><FooterColumn title="Explore" links={[["Browse homes", "/browse"], ["Estates", "/estates"], ["How it works", "/about"]]} /><FooterColumn title="Account" links={[["Sign in / Sign up", "/auth"], ["Dashboard", "/dashboard"], ["Saved homes", "/favorites"], ["Messages", "/messages"]]} /></div><div className="mt-10 border-t border-white/10 pt-5 text-xs text-slate-500">© {new Date().getFullYear()} Nyeri House Hunting Management System. Built for Nyeri County.</div></div></footer>;
}
function FooterColumn({ title, links }: { title: string; links: [string, string][] }) { return <div><div className="text-sm font-semibold text-white">{title}</div><div className="mt-4 grid gap-2 text-sm">{links.map(([label, href]) => <Link key={label} to={href as any} className="text-slate-400 hover:text-white">{label}</Link>)}</div></div>; }
