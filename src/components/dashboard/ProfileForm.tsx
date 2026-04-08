"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import {
  calculateAge,
  calculateBMR,
  cmToFeetInches,
  feetInchesToCm,
} from "@/lib/calculations";
import type { Profile } from "@/types";
import { cn } from "@/lib/utils";

interface Props {
  userId: string;
  initialProfile: Profile | null;
  isSetup: boolean;
  userEmail: string;
}

export default function ProfileForm({ userId, initialProfile, isSetup, userEmail }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [displayName, setDisplayName] = useState(initialProfile?.display_name ?? "");
  const [dob, setDob] = useState(initialProfile?.date_of_birth ?? "");
  const [heightUnit, setHeightUnit] = useState<"cm" | "imperial">(
    initialProfile?.height_unit ?? "cm"
  );
  const [heightCm, setHeightCm] = useState<number | "">(initialProfile?.height_cm ?? "");
  const [heightFeet, setHeightFeet] = useState<number | "">("");
  const [heightInches, setHeightInches] = useState<number | "">("");
  const [targetWeight, setTargetWeight] = useState<number | "">(
    initialProfile?.target_weight_kg ?? ""
  );
  const [targetCalories, setTargetCalories] = useState<number | "">(
    initialProfile?.target_daily_calories ?? ""
  );
  const [targetProtein, setTargetProtein] = useState<number | "">(
    initialProfile?.target_daily_protein ?? 120
  );
  const [waterGoal, setWaterGoal] = useState<number | "">(
    initialProfile?.water_goal_ml ?? 2500
  );
  const [bmr, setBmr] = useState<number | "">(initialProfile?.bmr ?? "");
  const [saving, setSaving] = useState(false);
  const [age, setAge] = useState<ReturnType<typeof calculateAge> | null>(null);

  // Update age display every second
  useEffect(() => {
    if (!dob) { setAge(null); return; }
    const update = () => setAge(calculateAge(dob));
    update();
    const id = setInterval(update, 86400000); // update daily
    return () => clearInterval(id);
  }, [dob]);

  // Sync imperial ↔ cm
  useEffect(() => {
    if (heightUnit === "imperial" && heightCm) {
      const { feet, inches } = cmToFeetInches(Number(heightCm));
      setHeightFeet(feet);
      setHeightInches(inches);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heightUnit]);

  // Auto-calculate BMR when fields change
  useEffect(() => {
    const hCm = heightUnit === "cm"
      ? (heightCm as number)
      : feetInchesToCm(Number(heightFeet) || 0, Number(heightInches) || 0);
    if (dob && hCm && targetWeight) {
      const ageYears = calculateAge(dob).years;
      const auto = calculateBMR(Number(targetWeight) || 70, hCm, ageYears);
      setBmr(auto);
    }
  }, [dob, heightCm, heightFeet, heightInches, targetWeight, heightUnit]);

  function getEffectiveHeightCm(): number | null {
    if (heightUnit === "cm") return heightCm ? Number(heightCm) : null;
    if (heightFeet !== "" || heightInches !== "") {
      return feetInchesToCm(Number(heightFeet) || 0, Number(heightInches) || 0);
    }
    return null;
  }

  async function handleSave() {
    setSaving(true);
    const hCm = getEffectiveHeightCm();
    const payload = {
      id: userId,
      display_name: displayName || null,
      date_of_birth: dob || null,
      height_cm: hCm,
      height_unit: heightUnit,
      target_weight_kg: targetWeight !== "" ? Number(targetWeight) : null,
      target_daily_calories: targetCalories !== "" ? Number(targetCalories) : null,
      target_daily_protein: targetProtein !== "" ? Number(targetProtein) : null,
      water_goal_ml: waterGoal !== "" ? Number(waterGoal) : 2500,
      bmr: bmr !== "" ? Number(bmr) : null,
    };
    await supabase.from("profiles").upsert(payload);
    setSaving(false);
    if (isSetup) router.push("/dashboard");
    else router.refresh();
  }

  const avatar = initialProfile?.avatar_url;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <p className="text-xs font-semibold tracking-widest uppercase text-brand-400">
          {isSetup ? "Welcome — let's set up your profile" : "Profile"}
        </p>
        <h1 className="text-2xl font-bold text-brand-800 mt-0.5">
          {isSetup ? "About You" : "Your Profile"}
        </h1>
        {isSetup && (
          <p className="text-brand-500 text-sm mt-1">
            This helps us calculate your score and track progress accurately.
          </p>
        )}
      </div>

      {/* Avatar + email */}
      <div className="card flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-brand-200 overflow-hidden shrink-0">
          {avatar ? (
            <Image src={avatar} alt="avatar" width={56} height={56} className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-brand-600 text-xl font-bold">
              {(displayName || userEmail).charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-brand-400 mb-1">Display name</p>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={userEmail}
            className="input text-sm"
          />
        </div>
      </div>

      {/* Date of Birth */}
      <div className="card">
        <label className="label flex items-center gap-2">
          <span>🎂</span> Date of Birth
        </label>
        <input
          type="date"
          value={dob}
          onChange={(e) => setDob(e.target.value)}
          max={new Date().toISOString().split("T")[0]}
          className="input"
        />
        {age && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 px-4 py-3 bg-brand-50 rounded-xl flex items-center justify-between"
          >
            <span className="text-xs text-brand-500 font-medium">Your exact age</span>
            <span className="text-sm font-bold text-brand-700 tabular-nums">
              {age.years}y {age.months}m {age.days}d
            </span>
          </motion.div>
        )}
      </div>

      {/* Height */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <label className="label mb-0 flex items-center gap-2">
            <span>📏</span> Height
          </label>
          <div className="flex rounded-xl overflow-hidden border border-brand-200 text-xs font-semibold">
            {(["cm", "imperial"] as const).map((u) => (
              <button
                key={u}
                onClick={() => setHeightUnit(u)}
                className={cn(
                  "px-3 py-1.5 transition-colors",
                  heightUnit === u
                    ? "bg-brand-500 text-white"
                    : "bg-white text-brand-600 hover:bg-brand-50"
                )}
              >
                {u === "cm" ? "cm" : "ft / in"}
              </button>
            ))}
          </div>
        </div>

        {heightUnit === "cm" ? (
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="175"
              min={100}
              max={250}
              step={0.5}
              className="input flex-1"
            />
            <span className="text-sm text-brand-400 font-medium w-8">cm</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={heightFeet}
              onChange={(e) => setHeightFeet(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="5"
              min={3}
              max={8}
              className="input flex-1"
            />
            <span className="text-sm text-brand-400 font-medium">ft</span>
            <input
              type="number"
              value={heightInches}
              onChange={(e) => setHeightInches(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="9"
              min={0}
              max={11}
              className="input flex-1"
            />
            <span className="text-sm text-brand-400 font-medium">in</span>
          </div>
        )}
        {getEffectiveHeightCm() && heightUnit === "imperial" && (
          <p className="text-xs text-brand-400 mt-1.5">
            = {getEffectiveHeightCm()} cm
          </p>
        )}
      </div>

      {/* Targets */}
      <div className="card space-y-4">
        <h3 className="font-semibold text-brand-800 text-sm uppercase tracking-wide flex items-center gap-2">
          <span>🎯</span> Targets & Goals
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Target Weight</label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={targetWeight}
                onChange={(e) => setTargetWeight(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="70"
                min={30}
                max={300}
                step={0.5}
                className="input"
              />
              <span className="text-sm text-brand-400 font-medium w-6">kg</span>
            </div>
          </div>

          <div>
            <label className="label">Daily Protein</label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={targetProtein}
                onChange={(e) => setTargetProtein(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="120"
                min={20}
                max={500}
                className="input"
              />
              <span className="text-sm text-brand-400 font-medium w-4">g</span>
            </div>
          </div>

          <div>
            <label className="label">Daily Calories</label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={targetCalories}
                onChange={(e) => setTargetCalories(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="2000"
                min={800}
                max={6000}
                className="input"
              />
              <span className="text-xs text-brand-400 font-medium">kcal</span>
            </div>
          </div>

          <div>
            <label className="label">Water Goal</label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={waterGoal}
                onChange={(e) => setWaterGoal(e.target.value === "" ? "" : Number(e.target.value))}
                placeholder="2500"
                min={500}
                max={6000}
                step={100}
                className="input"
              />
              <span className="text-sm text-brand-400 font-medium w-6">ml</span>
            </div>
          </div>
        </div>

        {/* BMR */}
        <div>
          <label className="label flex items-center justify-between">
            <span className="flex items-center gap-1.5">🔥 BMR (Basal Metabolic Rate)</span>
            <span className="text-xs text-brand-400 font-normal">Auto-calculated — editable</span>
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={bmr}
              onChange={(e) => setBmr(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="1800"
              min={800}
              max={5000}
              className="input"
            />
            <span className="text-xs text-brand-400 font-medium">kcal/day</span>
          </div>
          <p className="text-xs text-brand-400 mt-1.5">
            Calculated using the Mifflin-St Jeor equation based on your age, height, and target weight.
          </p>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving || !dob}
        className="btn-primary w-full py-3 text-base"
      >
        {saving ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Saving…
          </span>
        ) : isSetup ? (
          "Start Tracking →"
        ) : (
          "Save Profile"
        )}
      </button>
    </div>
  );
}
