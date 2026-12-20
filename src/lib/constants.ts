export const PRODUCT_CATEGORIES = [
  "CLEANSER",
  "SERUM",
  "MOISTURIZER",
  "SUNSCREEN",
  "TREATMENT",
  "TONER",
  "OTHER",
] as const;

export const TIME_OF_USE_OPTIONS = ["MORNING", "NIGHT", "BOTH"] as const;
export const ROUTINE_PERIODS = ["MORNING", "NIGHT"] as const;
export const DAYS_OF_WEEK = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const;

export const DAY_LABELS: Record<string, string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
};

export const CATEGORY_LABELS: Record<string, string> = {
  CLEANSER: "Cleanser",
  SERUM: "Serum",
  MOISTURIZER: "Moisturizer",
  SUNSCREEN: "Sunscreen",
  TREATMENT: "Treatment",
  TONER: "Toner",
  OTHER: "Other",
};

export const TIME_LABELS: Record<string, string> = {
  MORNING: "Morning",
  NIGHT: "Night",
  BOTH: "Morning & night",
};

export const PERIOD_LABELS: Record<string, string> = {
  MORNING: "Morning",
  NIGHT: "Night",
};

export const CONCERN_OPTIONS = [
  { value: "breakouts", label: "Breakouts" },
  { value: "dryness", label: "Dryness" },
  { value: "oiliness", label: "Oiliness" },
  { value: "redness", label: "Redness" },
  { value: "irritation", label: "Irritation" },
  { value: "flaking", label: "Flaking" },
  { value: "dullness", label: "Dullness" },
  { value: "dark-spots", label: "Dark spots" },
  { value: "sensitivity", label: "Sensitivity" },
] as const;

export const CONCERN_LABELS: Record<string, string> = Object.fromEntries(
  CONCERN_OPTIONS.map((c) => [c.value, c.label]),
);

export const SKIN_RATING_LABELS: Record<number, string> = {
  1: "Rough",
  2: "Not great",
  3: "Okay",
  4: "Good",
  5: "Glowing",
};

export const STRESS_LABELS: Record<number, string> = {
  1: "Calm",
  2: "Mostly calm",
  3: "Some stress",
  4: "Stressed",
  5: "Overwhelmed",
};

export const RECOMMENDATION_LABELS: Record<string, string> = {
  RECOMMENDED: "Recommended",
  NOT_RECOMMENDED: "Not recommended",
  UNSURE: "Not sure yet",
};

export function describeFrequency(p: { frequencyPerWeek: number | null; asNeeded: boolean }) {
  if (p.asNeeded) return "When needed";
  if (!p.frequencyPerWeek) return null;
  if (p.frequencyPerWeek >= 7) return "Every day";
  return `${p.frequencyPerWeek}× a week`;
}
