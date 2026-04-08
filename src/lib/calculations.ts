import { differenceInDays, parseISO, startOfDay } from "date-fns";
import type { AgeDisplay, CalorieStats, DailyLog, Profile, ScoreBreakdown } from "@/types";

// ─── Age ─────────────────────────────────────────────────────────────────────

export function calculateAge(dateOfBirth: string): AgeDisplay {
  const dob = parseISO(dateOfBirth);
  const today = startOfDay(new Date());

  let years = today.getFullYear() - dob.getFullYear();
  let months = today.getMonth() - dob.getMonth();
  let days = today.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { years, months, days };
}

// ─── Height conversion ───────────────────────────────────────────────────────

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return { feet, inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54 * 10) / 10;
}

// ─── BMR (Mifflin-St Jeor) ───────────────────────────────────────────────────

export function calculateBMR(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  sex: "male" | "female" = "male"
): number {
  const base =
    sex === "male"
      ? 10 * weightKg + 6.25 * heightCm - 5 * ageYears + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * ageYears - 161;
  return Math.round(base);
}

// ─── Calorie stats ───────────────────────────────────────────────────────────

export function calculateCalorieStats(
  log: Partial<DailyLog>,
  bmr: number
): CalorieStats {
  const totalFood =
    (log.breakfast_calories ?? 0) +
    (log.lunch_calories ?? 0) +
    (log.snacks_calories ?? 0) +
    (log.dinner_calories ?? 0);

  const totalProtein =
    (log.breakfast_protein ?? 0) +
    (log.lunch_protein ?? 0) +
    (log.snacks_protein ?? 0) +
    (log.dinner_protein ?? 0);

  const caloriesBurned = log.calories_burned ?? 0;
  // positive = deficit (eating less than you burn), negative = surplus
  const deficit = bmr + caloriesBurned - totalFood;

  return { totalFood, totalProtein, deficit };
}

// ─── Sleep duration ──────────────────────────────────────────────────────────

export function calculateSleepMinutes(
  sleepStart: string | null,
  sleepEnd: string | null
): number | null {
  if (!sleepStart || !sleepEnd) return null;

  const [sh, sm] = sleepStart.split(":").map(Number);
  const [eh, em] = sleepEnd.split(":").map(Number);

  let startMinutes = sh * 60 + sm;
  let endMinutes = eh * 60 + em;

  // Handle overnight sleep (e.g. 23:00 → 07:00)
  if (endMinutes <= startMinutes) {
    endMinutes += 24 * 60;
  }

  return endMinutes - startMinutes;
}

export function formatSleepDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// ─── Scoring ─────────────────────────────────────────────────────────────────

/**
 * Score breakdown (total out of 100):
 *  Medication  20 pts  (5 per pill × 4)
 *  Hygiene     20 pts  (teeth am 5, teeth pm 5, bath 5, redensyl 5)
 *  Nutrition   25 pts  (weight 5, calories 10, protein 5, water 5)
 *  Sleep       20 pts  (7-9h = 20, scaled for shorter/longer)
 *  Fitness     15 pts  (any burn logged 5, positive deficit 10)
 *
 * Hair oil is tracked but excluded from score.
 */
export function calculateScore(
  log: Partial<DailyLog>,
  profile: Pick<Profile, "target_daily_calories" | "target_daily_protein" | "water_goal_ml" | "bmr">
): ScoreBreakdown {
  const details = {
    morningPill:    log.morning_pill  ?? false,
    lunchPill:      log.lunch_pill    ?? false,
    eveningPill:    log.evening_pill  ?? false,
    dinnerPill:     log.dinner_pill   ?? false,
    teethMorning:   log.teeth_morning ?? false,
    teethNight:     log.teeth_night   ?? false,
    bath:           log.bath          ?? false,
    redensyl:       log.redensyl      ?? false,
    weightEntered:  log.weight_kg != null,
    caloriesOnTarget: false,
    proteinOnTarget: false,
    waterOnTarget:  false,
    sleepGood:      false,
    caloriesBurned: (log.calories_burned ?? 0) > 0,
  };

  // --- Medication (20 pts) ---
  const medication =
    (details.morningPill ? 5 : 0) +
    (details.lunchPill   ? 5 : 0) +
    (details.eveningPill ? 5 : 0) +
    (details.dinnerPill  ? 5 : 0);

  // --- Hygiene (20 pts) ---
  const hygiene =
    (details.teethMorning ? 5 : 0) +
    (details.teethNight   ? 5 : 0) +
    (details.bath         ? 5 : 0) +
    (details.redensyl     ? 5 : 0);

  // --- Nutrition (25 pts) ---
  const stats = calculateCalorieStats(log, profile.bmr ?? 1800);
  const calorieTarget = profile.target_daily_calories ?? 2000;
  const proteinTarget = profile.target_daily_protein ?? 120;
  const waterGoal = profile.water_goal_ml ?? 2500;

  // Calories: full 10 pts if within ±15% of target
  let calorieScore = 0;
  if (stats.totalFood > 0 && calorieTarget > 0) {
    const ratio = stats.totalFood / calorieTarget;
    if (ratio >= 0.85 && ratio <= 1.15) {
      calorieScore = 10;
      details.caloriesOnTarget = true;
    } else if (ratio >= 0.7 && ratio < 0.85) {
      calorieScore = 7;
    } else if (ratio > 1.15 && ratio <= 1.30) {
      calorieScore = 5;
    } else if (stats.totalFood > 0) {
      calorieScore = 3;
    }
  }

  const proteinScore = stats.totalProtein >= proteinTarget ? 5 : stats.totalProtein > 0 ? Math.round((stats.totalProtein / proteinTarget) * 5) : 0;
  details.proteinOnTarget = stats.totalProtein >= proteinTarget;

  const waterScore = (log.water_ml ?? 0) >= waterGoal ? 5 : (log.water_ml ?? 0) > 0 ? Math.round(((log.water_ml ?? 0) / waterGoal) * 5) : 0;
  details.waterOnTarget = (log.water_ml ?? 0) >= waterGoal;

  const weightScore = details.weightEntered ? 5 : 0;

  const nutrition = calorieScore + proteinScore + waterScore + weightScore;

  // --- Sleep (20 pts) ---
  const sleepMins = log.sleep_duration_minutes ?? calculateSleepMinutes(log.sleep_start ?? null, log.sleep_end ?? null) ?? 0;
  let sleepScore = 0;
  if (sleepMins > 0) {
    const sleepHours = sleepMins / 60;
    if (sleepHours >= 7 && sleepHours <= 9) {
      sleepScore = 20;
      details.sleepGood = true;
    } else if (sleepHours >= 6 && sleepHours < 7) {
      sleepScore = 15;
    } else if (sleepHours > 9 && sleepHours <= 10) {
      sleepScore = 15;
    } else if (sleepHours >= 5 && sleepHours < 6) {
      sleepScore = 10;
    } else if (sleepHours > 10) {
      sleepScore = 10;
    } else {
      sleepScore = 5;
    }
  }

  // --- Fitness (15 pts) ---
  const burnScore = details.caloriesBurned ? 5 : 0;
  let deficitScore = 0;
  if (stats.totalFood > 0 && stats.deficit > 0) {
    deficitScore = 10;
  } else if (stats.totalFood > 0 && stats.deficit > -200) {
    deficitScore = 5; // close to neutral
  }
  const fitness = burnScore + deficitScore;

  const total = Math.min(100, medication + hygiene + nutrition + sleepScore + fitness);

  return {
    total,
    medication,
    hygiene,
    nutrition,
    sleep: sleepScore,
    fitness,
    details,
  };
}

// ─── Streak ──────────────────────────────────────────────────────────────────

export function calculateStreak(
  logDates: string[], // sorted ascending ISO date strings
  scoreThreshold = 0
): { currentStreak: number; longestStreak: number } {
  if (logDates.length === 0) return { currentStreak: 0, longestStreak: 0 };

  const sorted = [...logDates].sort();
  const today = startOfDay(new Date());
  const todayStr = today.toISOString().split("T")[0];
  const yesterdayStr = new Date(today.getTime() - 86400000)
    .toISOString()
    .split("T")[0];

  // Current streak — walk backward from today
  let currentStreak = 0;
  let checkDate = sorted.includes(todayStr) ? todayStr : yesterdayStr;

  for (let i = sorted.length - 1; i >= 0; i--) {
    if (sorted[i] === checkDate) {
      currentStreak++;
      const prev = new Date(parseISO(checkDate).getTime() - 86400000);
      checkDate = prev.toISOString().split("T")[0];
    } else if (sorted[i] < checkDate) {
      break;
    }
  }

  // Longest streak
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const diff = differenceInDays(parseISO(sorted[i]), parseISO(sorted[i - 1]));
    if (diff === 1) {
      run++;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  return { currentStreak, longestStreak: Math.max(longest, currentStreak) };
}

// ─── Misc utils ──────────────────────────────────────────────────────────────

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 60) return "text-brand-500";
  if (score >= 40) return "text-warning";
  return "text-danger";
}

export function getScoreLabel(score: number): string {
  if (score >= 90) return "Exceptional";
  if (score >= 80) return "Great day";
  if (score >= 70) return "Good day";
  if (score >= 60) return "Decent";
  if (score >= 40) return "Getting there";
  return "Room to grow";
}
