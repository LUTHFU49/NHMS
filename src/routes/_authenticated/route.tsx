// Integration-managed style layout — but we author our own since it's needed for the app.
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("account_status")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!profileError && profile?.account_status === "suspended") {
      await supabase.auth.signOut();
      throw redirect({ to: "/auth", search: { reason: "suspended" } });
    }

    return { user: data.user };
  },
  component: () => <Outlet />,
});
