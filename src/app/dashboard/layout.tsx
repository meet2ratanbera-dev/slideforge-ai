import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { checkIsAdminUser } from "@/lib/ai/registry";
import { WorkspaceShell } from "@/components/dashboard/workspace-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const configured = isSupabaseConfigured();
  let userEmail: string | null = null;
  let userName: string | null = null;
  let isAdmin = false;

  if (configured) {
    const supabase = await createClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        redirect("/auth/login?next=/dashboard");
      }

      userEmail = user.email ?? null;
      isAdmin = await checkIsAdminUser(user.id, userEmail);
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single();

      userName =
        profile?.full_name ||
        (user.user_metadata?.full_name as string | undefined) ||
        userEmail?.split("@")[0] ||
        null;
    }
  }

  return (
    <WorkspaceShell
      userEmail={userEmail}
      userName={userName}
      isAdmin={isAdmin}
      supabaseConfigured={configured}
    >
      {children}
    </WorkspaceShell>
  );
}
