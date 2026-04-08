import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import HistoryView from "@/components/dashboard/HistoryView";

export const dynamic = "force-dynamic";

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/signin");

  const selectedDate = params.date ?? new Date().toISOString().split("T")[0];

  const [{ data: profile }, { data: log }, { data: allLogs }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("daily_logs")
      .select("*")
      .eq("user_id", user.id)
      .eq("log_date", selectedDate)
      .single(),
    supabase
      .from("daily_logs")
      .select("log_date, daily_score")
      .eq("user_id", user.id)
      .order("log_date", { ascending: false })
      .limit(90),
  ]);

  return (
    <HistoryView
      userId={user.id}
      selectedDate={selectedDate}
      log={log ?? null}
      profile={profile}
      loggedDates={(allLogs ?? []).map((l) => l.log_date)}
    />
  );
}
