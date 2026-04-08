"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { format, parseISO } from "date-fns";
import { createClient } from "@/lib/supabase/client";
import type { DailyLog, Profile } from "@/types";
import {
  calculateScore,
  calculateCalorieStats,
  calculateSleepMinutes,
  formatSleepDuration,
} from "@/lib/calculations";
import { cn, formatNumber } from "@/lib/utils";
import ScoreRing from "@/components/ui/ScoreRing";
import HabitCheckbox from "@/components/ui/HabitCheckbox";
import SectionCard from "@/components/ui/SectionCard";
import NumberInput from "@/components/ui/NumberInput";
import ProgressBar from "@/components/ui/ProgressBar";

interface Props {
  userId: string;
  date: string;
  initialLog: DailyLog | null;
  profile: Profile;
  readOnly?: boolean;
}

type LogFields = Omit<DailyLog, "id" | "user_id" | "log_date" | "created_at" | "updated_at">;

function emptyLog(): LogFields {
  return {
    weight_kg: null,
    morning_pill: false,
    lunch_pill: false,
    evening_pill: false,
    dinner_pill: false,
    breakfast_calories: null,
    breakfast_protein: null,
    lunch_calories: null,
    lunch_protein: null,
    snacks_calories: null,
    snacks_protein: null,
    dinner_calories: null,
    dinner_protein: null,
    water_ml: null,
    calories_burned: null,
    teeth_morning: false,
    teeth_night: false,
    bath: false,
    hair_oil: false,
    redensyl: false,
    sleep_start: null,
    sleep_end: null,
    sleep_duration_minutes: null,
    daily_score: null,
    notes: null,
  };
}

export default function DailyCheckIn({ userId, date, initialLog, profile, readOnly = false }: Props) {
  const [log, setLog] = useState<LogFields>(initialLog ? { ...initialLog } : emptyLog());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const supabase = createClient();

  const score = calculateScore(log, profile);
  const stats = calculateCalorieStats(log, profile.bmr ?? 1800);
  const sleepMins = calculateSleepMinutes(log.sleep_start, log.sleep_end);
  const waterGoal = profile.water_goal_ml ?? 2500;
  const calorieTarget = profile.target_daily_calories ?? 2000;
  const proteinTarget = profile.target_daily_protein ?? 120;

  function set<K extends keyof LogFields>(key: K, value: LogFields[K]) {
    setLog((prev) => ({ ...prev, [key]: value }));
  }

  // Auto-calculate sleep duration when times change
  useEffect(() => {
    if (log.sleep_start && log.sleep_end) {
      const mins = calculateSleepMinutes(log.sleep_start, log.sleep_end);
      setLog((prev) => ({ ...prev, sleep_duration_minutes: mins }));
    }
  }, [log.sleep_start, log.sleep_end]);

  const handleSave = useCallback(async () => {
    if (saving || readOnly) return;
    setSaving(true);
    const scoreVal = calculateScore(log, profile).total;
    const payload = {
      ...log,
      daily_score: scoreVal,
      sleep_duration_minutes:
        calculateSleepMinutes(log.sleep_start, log.sleep_end) ?? log.sleep_duration_minutes,
      user_id: userId,
      log_date: date,
    };

    const { error } = await supabase
      .from("daily_logs")
      .upsert(payload, { onConflict: "user_id,log_date" });

    setSaving(false);
    if (!error) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  }, [log, profile, userId, date, saving, readOnly, supabase]);

  // Auto-save with debounce
  useEffect(() => {
    if (readOnly) return;
    const timer = setTimeout(handleSave, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [log]);

  const dateLabel = format(parseISO(date), "EEEE, MMMM d");

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-brand-400">
            Daily Check-In
          </p>
          <h1 className="text-2xl font-bold text-brand-800 mt-0.5">{dateLabel}</h1>
        </div>
        <div className="flex items-center gap-2">
          {saving && (
            <span className="text-xs text-brand-400 flex items-center gap-1.5">
              <span className="w-3 h-3 border-2 border-brand-400 border-t-transparent rounded-full animate-spin inline-block" />
              Saving…
            </span>
          )}
          {saved && !saving && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="text-xs text-success font-medium flex items-center gap-1"
            >
              ✓ Saved
            </motion.span>
          )}
        </div>
      </div>

      {/* Score ring */}
      <div className="card flex flex-col items-center py-7 bg-gradient-to-b from-cream-50 to-white shadow-warm">
        <ScoreRing score={score.total} size={160} animate />
        {/* Score breakdown pills */}
        <div className="grid grid-cols-5 gap-2 mt-6 w-full max-w-xs">
          {[
            { label: "💊 Meds",    score: score.medication, max: 20 },
            { label: "🚿 Hygiene", score: score.hygiene,    max: 20 },
            { label: "🥗 Nutrition", score: score.nutrition, max: 25 },
            { label: "😴 Sleep",   score: score.sleep,      max: 20 },
            { label: "🏃 Fitness", score: score.fitness,    max: 15 },
          ].map((s) => (
            <div
              key={s.label}
              className="flex flex-col items-center gap-1 bg-brand-50 rounded-xl py-2"
            >
              <span className="text-base">{s.label.split(" ")[0]}</span>
              <span className="text-xs font-bold text-brand-700 tabular-nums">
                {s.score}/{s.max}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Weight — must-enter */}
      <div className="card border-l-4 border-brand-400">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">⚖️</span>
          <h3 className="font-semibold text-brand-800 text-sm uppercase tracking-wide">
            Today&apos;s Weight
          </h3>
          <span className="ml-auto text-xs bg-brand-100 text-brand-600 font-semibold px-2 py-0.5 rounded-full">
            Required
          </span>
        </div>
        <NumberInput
          label=""
          value={log.weight_kg ?? ""}
          onChange={(v) => set("weight_kg", v === "" ? null : v as number)}
          unit="kg"
          placeholder="0.0"
          min={20}
          max={300}
          step={0.1}
          disabled={readOnly}
        />
        {profile.target_weight_kg && log.weight_kg && (
          <p className="text-xs text-brand-500 mt-2">
            {log.weight_kg > profile.target_weight_kg
              ? `${(log.weight_kg - profile.target_weight_kg).toFixed(1)} kg to go`
              : "✓ At or below target weight!"}
          </p>
        )}
      </div>

      {/* Medication */}
      <SectionCard title="Medication" icon="💊">
        <div className="space-y-2">
          {[
            { key: "morning_pill" as const, label: "Morning Pill",  icon: "🌅" },
            { key: "lunch_pill"   as const, label: "Lunch Pill",    icon: "☀️"  },
            { key: "evening_pill" as const, label: "Evening Pill",  icon: "🌇"  },
            { key: "dinner_pill"  as const, label: "Dinner Pill",   icon: "🌙"  },
          ].map((pill) => (
            <HabitCheckbox
              key={pill.key}
              label={pill.label}
              icon={pill.icon}
              checked={log[pill.key]}
              onChange={(v) => set(pill.key, v)}
              disabled={readOnly}
            />
          ))}
        </div>
      </SectionCard>

      {/* Nutrition */}
      <SectionCard title="Nutrition" icon="🥗">
        <div className="space-y-4">
          {/* Meals */}
          {[
            { meal: "Breakfast", calKey: "breakfast_calories" as const, proKey: "breakfast_protein" as const, icon: "🌅" },
            { meal: "Lunch",     calKey: "lunch_calories"     as const, proKey: "lunch_protein"     as const, icon: "☀️"  },
            { meal: "Snacks",    calKey: "snacks_calories"    as const, proKey: "snacks_protein"    as const, icon: "🍎"  },
            { meal: "Dinner",    calKey: "dinner_calories"    as const, proKey: "dinner_protein"    as const, icon: "🌙"  },
          ].map(({ meal, calKey, proKey, icon }) => (
            <div key={meal} className="p-3 bg-cream-50 rounded-xl">
              <p className="text-sm font-medium text-brand-700 mb-2 flex items-center gap-1.5">
                <span>{icon}</span> {meal}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <NumberInput
                  label="Calories"
                  value={log[calKey] ?? ""}
                  onChange={(v) => set(calKey, v === "" ? null : v as number)}
                  unit="kcal"
                  placeholder="0"
                  min={0}
                  disabled={readOnly}
                />
                <NumberInput
                  label="Protein"
                  value={log[proKey] ?? ""}
                  onChange={(v) => set(proKey, v === "" ? null : v as number)}
                  unit="g"
                  placeholder="0"
                  min={0}
                  step={0.5}
                  disabled={readOnly}
                />
              </div>
            </div>
          ))}

          {/* Totals */}
          {stats.totalFood > 0 && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="text-center bg-brand-50 rounded-xl py-2.5">
                <p className="text-xs text-brand-400 mb-0.5">Total Cal</p>
                <p className="text-sm font-bold text-brand-700 tabular-nums">
                  {formatNumber(stats.totalFood)}
                </p>
              </div>
              <div className="text-center bg-brand-50 rounded-xl py-2.5">
                <p className="text-xs text-brand-400 mb-0.5">Protein</p>
                <p className="text-sm font-bold text-brand-700 tabular-nums">
                  {formatNumber(stats.totalProtein, 1)}g
                </p>
              </div>
              <div className={cn("text-center rounded-xl py-2.5", stats.deficit >= 0 ? "bg-green-50" : "bg-red-50")}>
                <p className="text-xs text-brand-400 mb-0.5">Deficit</p>
                <p className={cn("text-sm font-bold tabular-nums", stats.deficit >= 0 ? "text-success" : "text-danger")}>
                  {stats.deficit >= 0 ? "−" : "+"}{formatNumber(Math.abs(stats.deficit))}
                </p>
              </div>
            </div>
          )}

          {/* Water */}
          <div>
            <NumberInput
              label="💧 Water Intake"
              value={log.water_ml ?? ""}
              onChange={(v) => set("water_ml", v === "" ? null : v as number)}
              unit="ml"
              placeholder="0"
              min={0}
              disabled={readOnly}
            />
            {(log.water_ml ?? 0) > 0 && (
              <div className="mt-2">
                <ProgressBar
                  value={((log.water_ml ?? 0) / waterGoal) * 100}
                  color={(log.water_ml ?? 0) >= waterGoal ? "bg-blue-400" : "bg-brand-400"}
                  height={6}
                />
                <p className="text-xs text-brand-400 mt-1">
                  {formatNumber(log.water_ml ?? 0)} / {formatNumber(waterGoal)} ml
                </p>
              </div>
            )}
          </div>

          {/* Calorie target progress */}
          {calorieTarget > 0 && stats.totalFood > 0 && (
            <div>
              <ProgressBar
                value={(stats.totalFood / calorieTarget) * 100}
                color={
                  stats.totalFood / calorieTarget > 1.15
                    ? "bg-danger"
                    : stats.totalFood / calorieTarget >= 0.85
                    ? "bg-success"
                    : "bg-brand-400"
                }
                height={6}
              />
              <p className="text-xs text-brand-400 mt-1">
                {formatNumber(stats.totalFood)} / {formatNumber(calorieTarget)} kcal target
              </p>
            </div>
          )}
        </div>
      </SectionCard>

      {/* Fitness */}
      <SectionCard title="Fitness" icon="🏃">
        <NumberInput
          label="Calories Burned (from watch/wearable)"
          value={log.calories_burned ?? ""}
          onChange={(v) => set("calories_burned", v === "" ? null : v as number)}
          unit="kcal"
          placeholder="0"
          min={0}
          disabled={readOnly}
        />
        {profile.bmr && (log.calories_burned ?? 0) > 0 && stats.totalFood > 0 && (
          <div className={cn(
            "mt-3 px-4 py-3 rounded-xl text-sm font-medium",
            stats.deficit >= 0
              ? "bg-green-50 text-success"
              : "bg-red-50 text-danger"
          )}>
            {stats.deficit >= 0
              ? `🎯 ${formatNumber(stats.deficit)} kcal deficit today`
              : `⚠️ ${formatNumber(Math.abs(stats.deficit))} kcal surplus`}
            <p className="text-xs opacity-70 mt-0.5">
              BMR {formatNumber(profile.bmr)} + burned {formatNumber(log.calories_burned ?? 0)} − intake {formatNumber(stats.totalFood)}
            </p>
          </div>
        )}
      </SectionCard>

      {/* Hygiene */}
      <SectionCard title="Hygiene & Grooming" icon="🚿">
        <div className="space-y-2">
          {[
            { key: "teeth_morning" as const, label: "Brushed Teeth (Morning)", icon: "🌅" },
            { key: "teeth_night"   as const, label: "Brushed Teeth (Night)",   icon: "🌙"  },
            { key: "bath"          as const, label: "Bath / Shower",            icon: "🚿"  },
            { key: "hair_oil"      as const, label: "Hair Oil Applied",         icon: "💆" },
            { key: "redensyl"      as const, label: "Redensyl Applied",         icon: "🧴"  },
          ].map((item) => (
            <HabitCheckbox
              key={item.key}
              label={item.label}
              icon={item.icon}
              checked={log[item.key]}
              onChange={(v) => set(item.key, v)}
              disabled={readOnly}
            />
          ))}
        </div>
        <p className="text-xs text-brand-400 mt-3 flex items-center gap-1">
          <span>ℹ️</span> Hair oil is tracked but not counted in your score.
        </p>
      </SectionCard>

      {/* Sleep */}
      <SectionCard title="Sleep" icon="😴">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Went to sleep</label>
            <input
              type="time"
              value={log.sleep_start ?? ""}
              onChange={(e) => set("sleep_start", e.target.value || null)}
              disabled={readOnly}
              className="input"
            />
          </div>
          <div>
            <label className="label">Woke up</label>
            <input
              type="time"
              value={log.sleep_end ?? ""}
              onChange={(e) => set("sleep_end", e.target.value || null)}
              disabled={readOnly}
              className="input"
            />
          </div>
        </div>

        {sleepMins && sleepMins > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "mt-3 px-4 py-3 rounded-xl text-sm font-semibold flex items-center justify-between",
              sleepMins / 60 >= 7 && sleepMins / 60 <= 9
                ? "bg-green-50 text-success"
                : sleepMins / 60 >= 6
                ? "bg-brand-50 text-brand-600"
                : "bg-red-50 text-danger"
            )}
          >
            <span>😴 {formatSleepDuration(sleepMins)} of sleep</span>
            <span className="text-xs opacity-70">
              {sleepMins / 60 >= 7 && sleepMins / 60 <= 9
                ? "Optimal"
                : sleepMins / 60 >= 6
                ? "Decent"
                : "Too little"}
            </span>
          </motion.div>
        )}
      </SectionCard>

      {/* Notes */}
      <div className="card">
        <label className="label flex items-center gap-2">
          <span>📝</span> Notes (optional)
        </label>
        <textarea
          value={log.notes ?? ""}
          onChange={(e) => set("notes", e.target.value || null)}
          placeholder="How did today feel? Any wins or struggles?"
          rows={3}
          disabled={readOnly}
          className="input resize-none"
        />
      </div>

      {/* Manual save button */}
      {!readOnly && (
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-primary w-full py-3 text-base"
        >
          {saving ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Saving…
            </span>
          ) : (
            "Save Today's Log"
          )}
        </button>
      )}
    </div>
  );
}
