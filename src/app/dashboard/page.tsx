import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { todayISO } from "@/lib/utils";
import DailyCheckIn from "@/components/dashboard/DailyCheckIn";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/signin");

  const today = todayISO();

  const [{ data: profile }, { data: log }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("daily_logs")
      .select("*")
      .eq("user_id", user.id)
      .eq("log_date", today)
      .single(),
  ]);

  // If profile is incomplete, redirect to profile setup
  if (!profile?.date_of_birth || !profile?.height_cm) {
    redirect("/dashboard/profile?setup=true");
  }

  return (
    <DailyCheckIn
      userId={user.id}
      date={today}
      initialLog={log ?? null}
      profile={profile}
    />
  );
}
