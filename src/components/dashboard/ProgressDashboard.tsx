"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";
import { format, parseISO, subDays } from "date-fns";
import type { DailyLog, Profile } from "@/types";
import { calculateStreak, calculateCalorieStats, formatSleepDuration, getScoreColor } from "@/lib/calculations";
import { cn, formatNumber } from "@/lib/utils";
import StatCard from "@/components/ui/StatCard";

interface Props {
  logs: DailyLog[];
  profile: Profile | null;
}

type Range = "7d" | "30d" | "90d";
type ChartTab = "score" | "weight" | "calories" | "protein" | "sleep" | "water" | "deficit";

const CHART_COLOR = "#a97040";
const SUCCESS_COLOR = "#4caf7d";
const DANGER_COLOR = "#e05c5c";

export default function ProgressDashboard({ logs, profile }: Props) {
  const [range, setRange] = useState<Range>("30d");
  const [activeChart, setActiveChart] = useState<ChartTab>("score");

  const rangeDays = range === "7d" ? 7 : range === "30d" ? 30 : 90;

  const filteredLogs = useMemo(() => {
    const cutoff = subDays(new Date(), rangeDays).toISOString().split("T")[0];
    return logs.filter((l) => l.log_date >= cutoff);
  }, [logs, rangeDays]);

  const chartData = useMemo(() =>
    filteredLogs.map((l) => {
      const stats = calculateCalorieStats(l, profile?.bmr ?? 1800);
      const sleepH = l.sleep_duration_minutes ? l.sleep_duration_minutes / 60 : null;
      return {
        date: l.log_date,
        label: format(parseISO(l.log_date), "MMM d"),
        score: l.daily_score ?? null,
        weight: l.weight_kg ?? null,
        calories: stats.totalFood || null,
        protein: stats.totalProtein || null,
        sleep: sleepH ? Math.round(sleepH * 10) / 10 : null,
        water: l.water_ml ? Math.round(l.water_ml / 100) / 10 : null,
        deficit: stats.totalFood > 0 ? stats.deficit : null,
      };
    }),
  [filteredLogs, profile]);

  const streak = useMemo(() =>
    calculateStreak(logs.map((l) => l.log_date)),
  [logs]);

  // Summary stats
  const recentLogs = filteredLogs.filter((l) => l.daily_score != null);
  const avgScore = recentLogs.length
    ? Math.round(recentLogs.reduce((s, l) => s + (l.daily_score ?? 0), 0) / recentLogs.length)
    : 0;
  const latestWeight = [...logs].reverse().find((l) => l.weight_kg != null)?.weight_kg;
  const avgSleepMins = recentLogs.filter((l) => l.sleep_duration_minutes).length
    ? Math.round(
        recentLogs
          .filter((l) => l.sleep_duration_minutes)
          .reduce((s, l) => s + (l.sleep_duration_minutes ?? 0), 0) /
          recentLogs.filter((l) => l.sleep_duration_minutes).length
      )
    : 0;

  const chartTabs: { key: ChartTab; label: string; icon: string }[] = [
    { key: "score",    label: "Score",    icon: "⭐" },
    { key: "weight",   label: "Weight",   icon: "⚖️"  },
    { key: "calories", label: "Calories", icon: "🔥"  },
    { key: "protein",  label: "Protein",  icon: "💪"  },
    { key: "sleep",    label: "Sleep",    icon: "😴"  },
    { key: "water",    label: "Water",    icon: "💧"  },
    { key: "deficit",  label: "Deficit",  icon: "📉"  },
  ];

  const chartConfig: Record<ChartTab, {
    dataKey: string; unit: string; color: string;
    type: "line" | "area" | "bar";
    refLine?: number;
  }> = {
    score:    { dataKey: "score",    unit: "pts", color: CHART_COLOR,   type: "area",  refLine: 80 },
    weight:   { dataKey: "weight",   unit: "kg",  color: CHART_COLOR,   type: "line",  refLine: profile?.target_weight_kg ?? undefined },
    calories: { dataKey: "calories", unit: "kcal",color: "#e8a838",     type: "bar",   refLine: profile?.target_daily_calories ?? undefined },
    protein:  { dataKey: "protein",  unit: "g",   color: SUCCESS_COLOR, type: "bar",   refLine: profile?.target_daily_protein ?? undefined },
    sleep:    { dataKey: "sleep",    unit: "h",   color: "#7c6af7",     type: "area",  refLine: 7 },
    water:    { dataKey: "water",    unit: "L",   color: "#4a90d9",     type: "bar",   refLine: profile ? (profile.water_goal_ml / 1000) : undefined },
    deficit:  { dataKey: "deficit",  unit: "kcal",color: SUCCESS_COLOR, type: "bar" },
  };

  const cfg = chartConfig[activeChart];

  if (logs.length === 0) {
    return (
      <div className="space-y-5 animate-fade-up">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-brand-400">Progress</p>
          <h1 className="text-2xl font-bold text-brand-800 mt-0.5">Your Journey</h1>
        </div>
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">📊</div>
          <h3 className="font-semibold text-brand-700 mb-2">No data yet</h3>
          <p className="text-brand-400 text-sm">
            Start logging your daily habits and check back here to see your trends.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <p className="text-xs font-semibold tracking-widest uppercase text-brand-400">Progress</p>
        <h1 className="text-2xl font-bold text-brand-800 mt-0.5">Your Journey</h1>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Current Streak"
          value={streak.currentStreak}
          unit="days"
          icon="🔥"
          color={streak.currentStreak >= 7 ? "success" : "default"}
          subtext={`Best: ${streak.longestStreak} days`}
        />
        <StatCard
          label={`Avg Score (${range})`}
          value={avgScore}
          unit="pts"
          icon="⭐"
          color={avgScore >= 80 ? "success" : avgScore >= 60 ? "default" : "warning"}
        />
        <StatCard
          label="Current Weight"
          value={latestWeight ? `${latestWeight}` : "—"}
          unit={latestWeight ? "kg" : ""}
          icon="⚖️"
          subtext={profile?.target_weight_kg ? `Target: ${profile.target_weight_kg} kg` : undefined}
        />
        <StatCard
          label={`Avg Sleep (${range})`}
          value={avgSleepMins ? formatSleepDuration(avgSleepMins) : "—"}
          icon="😴"
          color={avgSleepMins >= 420 && avgSleepMins <= 540 ? "success" : "default"}
        />
      </div>

      {/* Range selector */}
      <div className="flex gap-2">
        {(["7d", "30d", "90d"] as Range[]).map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={cn(
              "px-4 py-1.5 rounded-xl text-xs font-semibold transition-all",
              range === r
                ? "bg-brand-500 text-white shadow-sm"
                : "bg-white border border-brand-200 text-brand-600 hover:border-brand-300"
            )}
          >
            {r === "7d" ? "7 days" : r === "30d" ? "30 days" : "90 days"}
          </button>
        ))}
      </div>

      {/* Chart card */}
      <div className="card">
        {/* Tab selector */}
        <div className="flex gap-1 overflow-x-auto pb-3 -mx-1 px-1 scrollbar-none mb-4">
          {chartTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveChart(tab.key)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0",
                activeChart === tab.key
                  ? "bg-brand-500 text-white"
                  : "bg-brand-50 text-brand-600 hover:bg-brand-100"
              )}
            >
              <span>{tab.icon}</span> {tab.label}
            </button>
          ))}
        </div>

        <motion.div
          key={activeChart}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="h-52"
        >
          <ResponsiveContainer width="100%" height="100%">
            {cfg.type === "area" ? (
              <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
                <defs>
                  <linearGradient id="gradFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={cfg.color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={cfg.color} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8d0b0" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#c08b60" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "#c08b60" }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip unit={cfg.unit} />} />
                {cfg.refLine != null && (
                  <ReferenceLine y={cfg.refLine} stroke={cfg.color} strokeDasharray="4 4" strokeOpacity={0.5} />
                )}
                <Area
                  type="monotone"
                  dataKey={cfg.dataKey}
                  stroke={cfg.color}
                  strokeWidth={2}
                  fill="url(#gradFill)"
                  dot={false}
                  activeDot={{ r: 5, fill: cfg.color }}
                  connectNulls
                />
              </AreaChart>
            ) : cfg.type === "bar" ? (
              <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8d0b0" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#c08b60" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "#c08b60" }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip unit={cfg.unit} />} />
                {cfg.refLine != null && (
                  <ReferenceLine y={cfg.refLine} stroke={CHART_COLOR} strokeDasharray="4 4" strokeOpacity={0.5} />
                )}
                <Bar
                  dataKey={cfg.dataKey}
                  fill={cfg.color}
                  radius={[4, 4, 0, 0]}
                  fillOpacity={0.85}
                />
              </BarChart>
            ) : (
              <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8d0b0" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#c08b60" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 10, fill: "#c08b60" }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip unit={cfg.unit} />} />
                {cfg.refLine != null && (
                  <ReferenceLine y={cfg.refLine} stroke={DANGER_COLOR} strokeDasharray="4 4" strokeOpacity={0.5} />
                )}
                <Line
                  type="monotone"
                  dataKey={cfg.dataKey}
                  stroke={cfg.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 5 }}
                  connectNulls
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Weekly breakdown */}
      <WeeklyBreakdown logs={filteredLogs} profile={profile} />

      {/* Streak calendar heatmap */}
      <StreakSection logs={logs} streak={streak} />
    </div>
  );
}

// ─── Custom tooltip ───────────────────────────────────────────────────────────

function CustomTooltip({ active, payload, label, unit }: {
  active?: boolean; payload?: { value: number }[]; label?: string; unit: string;
}) {
  if (!active || !payload?.length) return null;
  const val = payload[0]?.value;
  if (val == null) return null;
  return (
    <div className="bg-brand-800 text-white text-xs px-3 py-2 rounded-xl shadow-lg">
      <p className="font-medium mb-0.5">{label}</p>
      <p className="tabular-nums">{formatNumber(val, 1)} {unit}</p>
    </div>
  );
}

// ─── Weekly breakdown ─────────────────────────────────────────────────────────

function WeeklyBreakdown({ logs, profile }: { logs: DailyLog[]; profile: Profile | null }) {
  // Group last 4 weeks
  const weeks: { label: string; logs: DailyLog[]; avg: number }[] = [];
  for (let w = 0; w < 4; w++) {
    const weekEnd = subDays(new Date(), w * 7);
    const weekStart = subDays(weekEnd, 6);
    const ws = weekStart.toISOString().split("T")[0];
    const we = weekEnd.toISOString().split("T")[0];
    const wLogs = logs.filter((l) => l.log_date >= ws && l.log_date <= we && l.daily_score != null);
    const avg = wLogs.length
      ? Math.round(wLogs.reduce((s, l) => s + (l.daily_score ?? 0), 0) / wLogs.length)
      : 0;
    weeks.push({
      label: w === 0 ? "This week" : w === 1 ? "Last week" : `${w * 7}–${w * 7 + 6}d ago`,
      logs: wLogs,
      avg,
    });
  }

  return (
    <div className="card">
      <h3 className="font-semibold text-brand-800 text-sm uppercase tracking-wide mb-4 flex items-center gap-2">
        <span>📅</span> Weekly Breakdown
      </h3>
      <div className="space-y-3">
        {weeks.map((w) => (
          <div key={w.label} className="flex items-center gap-3">
            <span className="text-xs text-brand-500 font-medium w-24 shrink-0">{w.label}</span>
            <div className="flex-1 h-2 bg-brand-100 rounded-full overflow-hidden">
              <motion.div
                className={cn(
                  "h-full rounded-full",
                  w.avg >= 80 ? "bg-success" : w.avg >= 60 ? "bg-brand-400" : w.avg > 0 ? "bg-warning" : "bg-brand-200"
                )}
                initial={{ width: 0 }}
                animate={{ width: `${w.avg}%` }}
                transition={{ duration: 0.6, delay: 0.1 }}
              />
            </div>
            <span className={cn(
              "text-xs font-bold tabular-nums w-10 text-right",
              w.avg >= 80 ? "text-success" : w.avg >= 60 ? "text-brand-600" : w.avg > 0 ? "text-warning" : "text-brand-300"
            )}>
              {w.avg > 0 ? `${w.avg}` : "—"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Streak section ───────────────────────────────────────────────────────────

function StreakSection({
  logs,
  streak,
}: {
  logs: DailyLog[];
  streak: { currentStreak: number; longestStreak: number };
}) {
  const loggedSet = new Set(logs.map((l) => l.log_date));

  // Show last 35 days as heatmap
  const days = Array.from({ length: 35 }, (_, i) => {
    const d = subDays(new Date(), 34 - i);
    const ds = d.toISOString().split("T")[0];
    return { date: ds, logged: loggedSet.has(ds), label: format(d, "MMM d") };
  });

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-brand-800 text-sm uppercase tracking-wide flex items-center gap-2">
          <span>🔥</span> Streak
        </h3>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-brand-500">
            Current: <strong className="text-brand-700">{streak.currentStreak}d</strong>
          </span>
          <span className="text-brand-500">
            Best: <strong className="text-brand-700">{streak.longestStreak}d</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {["M","T","W","T","F","S","S"].map((d, i) => (
          <div key={i} className="text-center text-[10px] font-semibold text-brand-300 pb-1">{d}</div>
        ))}
        {/* Pad to align with correct weekday */}
        {Array.from({ length: (days[0] ? (parseISO(days[0].date).getDay() + 6) % 7 : 0) }, (_, i) => (
          <div key={`p${i}`} />
        ))}
        {days.map((d) => (
          <div
            key={d.date}
            title={`${d.label}${d.logged ? " ✓" : ""}`}
            className={cn(
              "aspect-square rounded-md transition-colors",
              d.logged ? "bg-brand-500" : "bg-brand-100"
            )}
          />
        ))}
      </div>
      <p className="text-xs text-brand-400 mt-2 text-right">Last 35 days</p>
    </div>
  );
}
