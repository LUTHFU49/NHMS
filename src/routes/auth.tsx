import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Home as HomeIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — NHHMS" },
      { name: "description", content: "Sign in or create an account to book viewings, list properties, or manage your dashboard on NHHMS." },
      { property: "og:title", content: "Sign in — NHHMS" },
      { property: "og:description", content: "Sign in or create an account on NHHMS." },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { next?: string; reason?: "suspended" } => {
    const next = typeof s.next === "string" && s.next.startsWith("/") && !s.next.startsWith("//") ? s.next : undefined;
    const reason = s.reason === "suspended" ? "suspended" as const : undefined;
    return { ...(next ? { next } : {}), ...(reason ? { reason } : {}) };
  },
  component: AuthPage,
});

const emailSchema = z.string().trim().email("Enter a valid email").max(255);
const passwordSchema = z.string().min(8, "At least 8 characters").max(72);

type FormError = { headline: string; detail?: string; raw?: string };

/** Map a Supabase auth error to a precise, user-facing explanation. */
function explainAuthError(err: unknown, mode: "signin" | "signup"): FormError {
  if (err instanceof z.ZodError) {
    return { headline: err.issues[0]?.message ?? "Check the details you entered." };
  }
  const e = err as { message?: string; code?: string; status?: number } | null;
  const raw = e?.message ?? String(err);
  const code = e?.code ?? "";
  const status = e?.status;
  const rawLabel = [code || undefined, status ? `HTTP ${status}` : undefined, raw]
    .filter(Boolean)
    .join(" · ");
  const m = raw.toLowerCase();

  if (code === "weak_password" || /pwned|leaked|breach|weak password|password is known/.test(m)) {
    return {
      headline: "Password rejected — it appears in known data breaches.",
      detail:
        "Your account was NOT created. Passwords are checked against public breach lists (HaveIBeenPwned). Pick something unique — 3 random words plus a number works well.",
      raw: rawLabel,
    };
  }
  if (/at least|should be at least|password.*(short|length)/.test(m)) {
    return { headline: "Password too short.", detail: "Use at least 8 characters.", raw: rawLabel };
  }
  if (code === "user_already_exists" || /already registered|already exists|user already/.test(m)) {
    return {
      headline: "An account with this email already exists.",
      detail: "Use the Sign in tab, or reset your password if you've forgotten it.",
      raw: rawLabel,
    };
  }
  if (code === "email_address_invalid" || /invalid email|email address.*invalid/.test(m)) {
    return { headline: "That email address was rejected.", detail: "Double-check the spelling and try again.", raw: rawLabel };
  }
  if (code === "email_not_confirmed" || /confirm/.test(m)) {
    return {
      headline: "Email not confirmed yet.",
      detail: "Open the confirmation link we emailed you, then sign in.",
      raw: rawLabel,
    };
  }
  if (code === "invalid_credentials" || /invalid login credentials/.test(m)) {
    return {
      headline: "No account matches that email and password.",
      detail:
        "If you just tried to sign up, the account may never have been created (for example, a breached password is rejected). Try the Sign up tab — you'll see the exact reason there.",
      raw: rawLabel,
    };
  }
  if (code === "over_email_send_rate_limit" || /rate limit|too many requests/.test(m)) {
    return { headline: "Too many attempts — wait a minute and try again.", raw: rawLabel };
  }
  if (code === "signup_disabled" || /signups? not allowed|disabled/.test(m)) {
    return { headline: "New sign-ups are currently disabled.", raw: rawLabel };
  }
  return {
    headline: mode === "signup" ? "Sign up failed." : "Sign in failed.",
    detail: raw,
    raw: rawLabel,
  };
}

function AuthAlert({ error }: { error: FormError }) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
    >
      <p className="font-semibold leading-snug">{error.headline}</p>
      {error.detail && <p className="mt-1 text-destructive/90 leading-relaxed">{error.detail}</p>}
      {error.raw && (
        <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-destructive/70 break-words">
          {error.raw}
        </p>
      )}
    </div>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const { next, reason } = Route.useSearch();
  const goNext = () => {
    if (next) { window.location.href = next; return; }
    navigate({ to: "/dashboard", replace: true });
  };
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [pendingConfirm, setPendingConfirm] = useState(false);
  const [signInError, setSignInError] = useState<FormError | null>(null);
  const [signUpError, setSignUpError] = useState<FormError | null>(null);


  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) goNext(); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      if (s) goNext();
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, next]);

  const handleGoogle = async () => {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: next ? window.location.origin + next : window.location.origin });
    if (result.error) { toast.error(result.error.message ?? "Google sign-in failed"); setLoading(false); return; }
    if (result.redirected) return;
    navigate({ to: "/dashboard", replace: true });
  };

  const handleSignIn = async () => {
    setSignInError(null);
    setSignUpError(null);
    try {
      emailSchema.parse(email); passwordSchema.parse(password);
      setLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.session) throw new Error("Could not start a session. Try again.");
      goNext();
    } catch (e) {
      const err = explainAuthError(e, "signin");
      if (/not confirmed/i.test(err.headline)) setPendingConfirm(true);
      setSignInError(err);
      toast.error(err.headline);
    }
    finally { setLoading(false); }
  };

  const handleSignUp = async () => {
    setSignInError(null);
    setSignUpError(null);
    try {
      emailSchema.parse(email); passwordSchema.parse(password);
      setLoading(true);
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { emailRedirectTo: next ? window.location.origin + next : window.location.origin, data: { full_name: fullName } },
      });
      if (error) throw error;
      if (!data.session) {
        setPendingConfirm(true);
        toast.success("Account created — check your email to confirm, then sign in.");
        return;
      }
      toast.success("Account created — you're signed in.");
      goNext();
    } catch (e) {
      const err = explainAuthError(e, "signup");
      setSignUpError(err);
      toast.error(err.headline);
    }
    finally { setLoading(false); }
  };



  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 text-primary-foreground" style={{ background: "var(--gradient-hero)" }}>
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-md bg-primary-foreground/10"><HomeIcon className="h-4 w-4" /></div>
          <span className="font-semibold">NHHMS</span>
        </Link>
        <div>
          <h1 className="text-4xl font-semibold tracking-tight">Trusted rentals across Nyeri County.</h1>
          <p className="mt-4 text-primary-foreground/80 max-w-md">Sign in to book viewings, or register to list your properties and connect with verified house hunters.</p>
        </div>
        <div className="text-xs text-primary-foreground/60">© {new Date().getFullYear()} Nyeri House Hunting Management System</div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 sm:p-8">
            <Link to="/" className="lg:hidden flex items-center gap-2 mb-6">
              <div className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground"><HomeIcon className="h-4 w-4" /></div>
              <span className="font-semibold">NHHMS</span>
            </Link>
            <h2 className="text-2xl font-semibold">Welcome</h2>
            <p className="mt-1 text-sm text-muted-foreground">Sign in or create your NHHMS account.</p>
            {reason === "suspended" && (
              <div role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <p className="font-semibold">Account suspended</p>
                <p className="mt-1 text-xs">This account is temporarily restricted from using NHHMS. Contact NHHMS support if you believe this is a mistake.</p>
              </div>
            )}
            {pendingConfirm && (

              <p className="mt-3 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
                Check your inbox for a confirmation link, then sign in below.
              </p>
            )}



            <Button onClick={handleGoogle} variant="outline" className="w-full mt-6" disabled={loading}>
              <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.83z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
              Continue with Google
            </Button>

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground"><div className="h-px flex-1 bg-border" />OR<div className="h-px flex-1 bg-border" /></div>

            <Tabs defaultValue="signin">
              <TabsList className="grid grid-cols-2 w-full"><TabsTrigger value="signin">Sign in</TabsTrigger><TabsTrigger value="signup">Sign up</TabsTrigger></TabsList>
              <TabsContent value="signin" className="space-y-3 mt-4">
                {signInError && <AuthAlert error={signInError} />}
                <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" /></div>
                <div><Label>Password</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1" /></div>
                <Button className="w-full" onClick={handleSignIn} disabled={loading}>{loading ? "Signing in…" : "Sign in"}</Button>
              </TabsContent>
              <TabsContent value="signup" className="space-y-3 mt-4">
                {signUpError && <AuthAlert error={signUpError} />}
                <div><Label>Full name</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1" /></div>

                <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" /></div>
                <div><Label>Password</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1" /><p className="text-xs text-muted-foreground mt-1">At least 8 characters.</p></div>
                <Button className="w-full" onClick={handleSignUp} disabled={loading}>{loading ? "Creating account…" : "Create account"}</Button>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
