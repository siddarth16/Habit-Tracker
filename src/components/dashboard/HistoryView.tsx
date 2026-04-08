"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { format, parseISO, addDays, subDays, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isFuture } from "date-fns";
import { motion } from "framer-motion";
import type { DailyLog, Profile } from "@/types";
import { cn, todayISO } from "@/lib/utils";
import DailyCheckIn from "./DailyCheckIn";

interface Props {
  userId: string;
  selectedDate: string;
  log: DailyLog | null;
  profile: Profile | null;
  loggedDates: string[];
}

export default function HistoryView({ userId, selectedDate, log, profile, loggedDates }: Props) {
  const router = useRouter();
  const [viewMonth, setViewMonth] = useState(parseISO(selectedDate));

  const loggedSet = new Set(loggedDates);

  function goToDate(dateStr: string) {
    router.push(`/dashboard/history?date=${dateStr}`);
  }

  function navMonth(dir: 1 | -1) {
    setViewMonth((d) => {
      const next = new Date(d.getFullYear(), d.getMonth() + dir, 1);
      return next;
    });
  }

  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Pad to start on Monday
  const startPad = (monthStart.getDay() + 6) % 7; // Mon=0
  const paddedDays = [
    ...Array(startPad).fill(null),
    ...days,
  ];

  const todayStr = todayISO();
  const selectedParsed = parseISO(selectedDate);

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <p className="text-xs font-semibold tracking-widest uppercase text-brand-400">History</p>
        <h1 className="text-2xl font-bold text-brand-800 mt-0.5">Past Entries</h1>
      </div>

      {/* Calendar */}
      <div className="card">
        {/* Month nav */}
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navMonth(-1)} className="btn-ghost px-2 py-1.5 text-lg">‹</button>
          <span className="font-semibold text-brand-800 text-sm">
            {format(viewMonth, "MMMM yyyy")}
          </span>
          <button
            onClick={() => navMonth(1)}
            disabled={isSameMonth(viewMonth, new Date())}
            className="btn-ghost px-2 py-1.5 text-lg disabled:opacity-30"
          >
            ›
          </button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 mb-1">
          {["M","T","W","T","F","S","S"].map((d, i) => (
            <div key={i} className="text-center text-xs font-semibold text-brand-400 py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Days */}
        <div className="grid grid-cols-7 gap-1">
          {paddedDays.map((day, i) => {
            if (!day) return <div key={`pad-${i}`} />;
            const ds = format(day, "yyyy-MM-dd");
            const isSelected = ds === selectedDate;
            const hasLog = loggedSet.has(ds);
            const isToday_ = ds === todayStr;
            const future = isFuture(day) && !isToday_;

            return (
              <button
                key={ds}
                disabled={future}
                onClick={() => goToDate(ds)}
                className={cn(
                  "relative aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-medium transition-all",
                  isSelected
                    ? "bg-brand-500 text-white shadow-sm"
                    : isToday_
                    ? "bg-brand-100 text-brand-700 font-bold"
                    : future
                    ? "text-brand-200 cursor-not-allowed"
                    : "text-brand-700 hover:bg-brand-50"
                )}
              >
                {day.getDate()}
                {hasLog && !isSelected && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-brand-400" />
                )}
                {hasLog && isSelected && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-white opacity-80" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Date nav arrows */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => goToDate(format(subDays(selectedParsed, 1), "yyyy-MM-dd"))}
          className="btn-outline flex items-center gap-1.5 text-sm"
        >
          ← {format(subDays(selectedParsed, 1), "MMM d")}
        </button>
        <span className="text-sm font-semibold text-brand-700">
          {isToday(selectedParsed)
            ? "Today"
            : format(selectedParsed, "EEE, MMM d")}
        </span>
        <button
          onClick={() => goToDate(format(addDays(selectedParsed, 1), "yyyy-MM-dd"))}
          disabled={selectedDate >= todayStr}
          className="btn-outline flex items-center gap-1.5 text-sm disabled:opacity-30"
        >
          {format(addDays(selectedParsed, 1), "MMM d")} →
        </button>
      </div>

      {/* Log for selected date */}
      {profile ? (
        <motion.div key={selectedDate} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          {selectedDate === todayStr ? (
            <div className="text-center py-4">
              <a href="/dashboard" className="btn-primary inline-block">
                Go to Today&apos;s Check-In →
              </a>
            </div>
          ) : (
            <DailyCheckIn
              userId={userId}
              date={selectedDate}
              initialLog={log}
              profile={profile}
              readOnly={false}
            />
          )}
        </motion.div>
      ) : (
        <div className="card text-center text-brand-400 py-8">
          Please complete your profile first.
        </div>
      )}
    </div>
  );
}
