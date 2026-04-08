export interface Profile {
  id: string;
  date_of_birth: string | null;
  height_cm: number | null;
  height_unit: "cm" | "imperial";
  target_weight_kg: number | null;
  target_daily_calories: number | null;
  target_daily_protein: number | null;
  water_goal_ml: number;
  bmr: number | null;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyLog {
  id: string;
  user_id: string;
  log_date: string; // ISO date string YYYY-MM-DD
  // Weight
  weight_kg: number | null;
  // Medication
  morning_pill: boolean;
  lunch_pill: boolean;
  evening_pill: boolean;
  dinner_pill: boolean;
  // Nutrition
  breakfast_calories: number | null;
  breakfast_protein: number | null;
  lunch_calories: number | null;
  lunch_protein: number | null;
  snacks_calories: number | null;
  snacks_protein: number | null;
  dinner_calories: number | null;
  dinner_protein: number | null;
  water_ml: number | null;
  // Fitness
  calories_burned: number | null;
  // Hygiene
  teeth_morning: boolean;
  teeth_night: boolean;
  bath: boolean;
  hair_oil: boolean;
  redensyl: boolean;
  // Sleep
  sleep_start: string | null; // HH:MM
  sleep_end: string | null;   // HH:MM
  sleep_duration_minutes: number | null;
  // Calculated
  daily_score: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScoreBreakdown {
  total: number;
  medication: number;
  hygiene: number;
  nutrition: number;
  sleep: number;
  fitness: number;
  details: {
    morningPill: boolean;
    lunchPill: boolean;
    eveningPill: boolean;
    dinnerPill: boolean;
    teethMorning: boolean;
    teethNight: boolean;
    bath: boolean;
    redensyl: boolean;
    weightEntered: boolean;
    caloriesOnTarget: boolean;
    proteinOnTarget: boolean;
    waterOnTarget: boolean;
    sleepGood: boolean;
    caloriesBurned: boolean;
  };
}

export interface AgeDisplay {
  years: number;
  months: number;
  days: number;
}

export interface CalorieStats {
  totalFood: number;
  totalProtein: number;
  deficit: number; // positive = deficit (good), negative = surplus
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastLogDate: string | null;
}

export interface WeeklyStats {
  avgScore: number;
  avgCalories: number;
  avgProtein: number;
  avgSleep: number;
  avgWater: number;
  logsCount: number;
}
