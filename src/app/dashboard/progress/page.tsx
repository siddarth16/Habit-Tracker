import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ProgressDashboard from "@/components/dashboard/ProgressDashboard";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/signin");

  const [{ data: profile }, { data: logs }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("daily_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("log_date", { ascending: true })
      .limit(90),
  ]);

  return (
    <ProgressDashboard
      logs={logs ?? []}
      profile={profile}
    />
  );
}
