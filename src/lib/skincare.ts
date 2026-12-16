/**
 * Skincare domain rules: active ingredients, routine conflict checks, step order,
 * and product expiry. Pure functions only (no DB), so they can run on server and client.
 *
 * The guidance here is general, commonly-cited advice — not medical advice. Messages are
 * worded as suggestions, and a dermatologist's instructions always win.
 */

import { addMonthsToDate, daysBetween, toDateKey } from "@/lib/dates";

export const ACTIVES = [
  "RETINOID",
  "AHA",
  "BHA",
  "PHA",
  "VITAMIN_C",
  "BENZOYL_PEROXIDE",
  "NIACINAMIDE",
  "AZELAIC_ACID",
  "COPPER_PEPTIDES",
  "HYDROQUINONE",
  "HYALURONIC_ACID",
  "CERAMIDES",
  "SPF",
] as const;

export type Active = (typeof ACTIVES)[number];

export const ACTIVE_LABELS: Record<Active, string> = {
  RETINOID: "Retinoid",
  AHA: "AHA",
  BHA: "BHA",
  PHA: "PHA",
  VITAMIN_C: "Vitamin C",
  BENZOYL_PEROXIDE: "Benzoyl peroxide",
  NIACINAMIDE: "Niacinamide",
  AZELAIC_ACID: "Azelaic acid",
  COPPER_PEPTIDES: "Copper peptides",
  HYDROQUINONE: "Hydroquinone",
  HYALURONIC_ACID: "Hyaluronic acid",
  CERAMIDES: "Ceramides",
  SPF: "SPF",
};

/** Ingredient keywords (lowercase) that imply an active. */
const ACTIVE_KEYWORDS: Record<Active, string[]> = {
  RETINOID: ["retinol", "retinal", "retinaldehyde", "tretinoin", "adapalene", "differin", "tazarotene", "retinyl", "hydroxypinacolone retinoate", "granactive retinoid", "trifarotene"],
  AHA: ["glycolic acid", "lactic acid", "mandelic acid", "malic acid", "tartaric acid", "citric acid"],
  BHA: ["salicylic acid", "betaine salicylate", "willow bark"],
  PHA: ["gluconolactone", "lactobionic acid"],
  VITAMIN_C: ["ascorbic acid", "ascorbyl", "ascorbate", "ethyl ascorbic", "vitamin c", "tetrahexyldecyl ascorbate"],
  BENZOYL_PEROXIDE: ["benzoyl peroxide"],
  NIACINAMIDE: ["niacinamide", "nicotinamide"],
  AZELAIC_ACID: ["azelaic acid", "azeloglicina", "potassium azeloyl diglycinate"],
  COPPER_PEPTIDES: ["copper tripeptide", "ghk-cu", "copper peptide"],
  HYDROQUINONE: ["hydroquinone"],
  HYALURONIC_ACID: ["hyaluronic acid", "sodium hyaluronate", "hyaluronate"],
  CERAMIDES: ["ceramide"],
  SPF: ["zinc oxide", "titanium dioxide", "avobenzone", "octinoxate", "octocrylene", "homosalate", "tinosorb", "uvinul", "ethylhexyl methoxycinnamate", "bemotrizinol", "spf"],
};

/** Suggests actives found in a free-text ingredient list (and product name). */
export function detectActives(...texts: Array<string | null | undefined>): Active[] {
  const haystack = texts.filter(Boolean).join(" \n ").toLowerCase();
  if (!haystack.trim()) return [];
  return ACTIVES.filter((active) => ACTIVE_KEYWORDS[active].some((kw) => haystack.includes(kw)));
}

export function parseActives(value: unknown): Active[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is Active => typeof v === "string" && (ACTIVES as readonly string[]).includes(v));
}

// ---------------------------------------------------------------------------
// Routine checks
// ---------------------------------------------------------------------------

export type CheckProduct = {
  id: string;
  name: string;
  category: string;
  actives: Active[];
  isActive?: boolean;
  expiresOn?: string | null; // YYYY-MM-DD effective expiry
};

export type RoutineWarning = {
  level: "warning" | "tip";
  message: string;
};

const EXFOLIANTS: Active[] = ["AHA", "BHA", "PHA"];

/** Pairs that are commonly advised against layering in the same routine. */
const CONFLICT_PAIRS: Array<{ a: Active[]; b: Active[]; message: string }> = [
  {
    a: ["RETINOID"],
    b: ["AHA", "BHA"],
    message: "Retinoids with AHA/BHA acids in the same routine often cause irritation. Many people use them on alternate nights.",
  },
  {
    a: ["RETINOID"],
    b: ["BENZOYL_PEROXIDE"],
    message: "Benzoyl peroxide can deactivate some retinoids (like retinol) and both are drying. Consider using them at different times.",
  },
  {
    a: ["VITAMIN_C"],
    b: ["AHA", "BHA"],
    message: "Vitamin C with strong acids can be irritating for sensitive skin. Try using them at different times of day.",
  },
  {
    a: ["VITAMIN_C"],
    b: ["BENZOYL_PEROXIDE"],
    message: "Benzoyl peroxide can oxidize vitamin C and make it less effective.",
  },
  {
    a: ["COPPER_PEPTIDES"],
    b: ["VITAMIN_C", "AHA", "BHA"],
    message: "Copper peptides are usually not layered with vitamin C or acids, as they may reduce each other's effect.",
  },
  {
    a: ["RETINOID"],
    b: ["RETINOID"],
    message: "More than one retinoid in the same routine — that is usually more irritation, not better results.",
  },
];

/** Typical application order: thinnest to thickest, sunscreen last. */
const CATEGORY_ORDER: Record<string, number> = {
  CLEANSER: 1,
  TONER: 2,
  TREATMENT: 3,
  SERUM: 3,
  OTHER: 4,
  MOISTURIZER: 5,
  SUNSCREEN: 6,
};

export function checkRoutine(period: "MORNING" | "NIGHT", products: CheckProduct[], today?: string): RoutineWarning[] {
  const warnings: RoutineWarning[] = [];
  const present = products.filter(Boolean);

  // Conflicting actives
  for (const rule of CONFLICT_PAIRS) {
    const left = present.filter((p) => p.actives.some((x) => rule.a.includes(x)));
    const right = present.filter((p) => p.actives.some((x) => rule.b.includes(x)));
    const sameGroup = rule.a.join() === rule.b.join();
    const conflict = sameGroup
      ? left.length > 1
      : left.some((l) => right.some((r) => r.id !== l.id));
    if (conflict) {
      const names = sameGroup ? left.map((p) => p.name) : [...new Set([...left, ...right].map((p) => p.name))];
      warnings.push({ level: "warning", message: `${rule.message} (${names.join(", ")})` });
    }
  }

  // Duplicate exfoliants
  const exfoliating = present.filter((p) => p.actives.some((a) => EXFOLIANTS.includes(a)));
  if (exfoliating.length > 1) {
    warnings.push({
      level: "warning",
      message: `Several exfoliating products in one routine (${exfoliating.map((p) => p.name).join(", ")}). That can damage your skin barrier.`,
    });
  }

  // Duplicate product in the same routine
  const seen = new Set<string>();
  for (const p of present) {
    if (seen.has(p.id)) {
      warnings.push({ level: "warning", message: `${p.name} appears more than once in this routine.` });
    }
    seen.add(p.id);
  }

  const photosensitizing = present.filter((p) => p.actives.some((a) => a === "RETINOID" || a === "AHA"));
  const hasSunscreen = present.some((p) => p.category === "SUNSCREEN" || p.actives.includes("SPF"));

  if (period === "MORNING") {
    const retinoids = present.filter((p) => p.actives.includes("RETINOID"));
    if (retinoids.length) {
      warnings.push({
        level: "warning",
        message: `Retinoids break down in sunlight and are usually applied at night (${retinoids.map((p) => p.name).join(", ")}).`,
      });
    }
    if (!hasSunscreen && present.length > 0) {
      warnings.push({
        level: photosensitizing.length ? "warning" : "tip",
        message: photosensitizing.length
          ? "No sunscreen in this morning routine while using retinoids or AHAs — they make skin more sensitive to the sun."
          : "Tip: finishing your morning routine with sunscreen protects your progress.",
      });
    }
  }

  if (period === "NIGHT" && hasSunscreen) {
    warnings.push({ level: "tip", message: "Sunscreen isn't needed at night — you can remove it from this routine." });
  }

  // Step order
  for (let i = 1; i < present.length; i++) {
    const prev = present[i - 1];
    const cur = present[i];
    const prevRank = CATEGORY_ORDER[prev.category] ?? 4;
    const curRank = CATEGORY_ORDER[cur.category] ?? 4;
    if (curRank < prevRank && (cur.category === "CLEANSER" || prev.category === "SUNSCREEN" || prev.category === "MOISTURIZER")) {
      warnings.push({
        level: "tip",
        message: `Order: ${cur.name} (${cur.category.toLowerCase()}) usually goes before ${prev.name} (${prev.category.toLowerCase()}).`,
      });
      break;
    }
  }

  // Inactive or expired products
  for (const p of present) {
    if (p.isActive === false) {
      warnings.push({ level: "warning", message: `${p.name} is marked inactive, so it won't show up in your daily checklist.` });
    }
    if (today && p.expiresOn && p.expiresOn < today) {
      warnings.push({ level: "warning", message: `${p.name} is past its expiry date.` });
    }
  }

  return warnings;
}

// ---------------------------------------------------------------------------
// Expiry
// ---------------------------------------------------------------------------

/** The earliest of the printed expiry date and opened + PAO months. */
export function effectiveExpiry(p: { openedAt?: Date | null; paoMonths?: number | null; expiresAt?: Date | null }): string | null {
  const candidates: string[] = [];
  if (p.expiresAt) candidates.push(toDateKey(p.expiresAt));
  if (p.openedAt && p.paoMonths && p.paoMonths > 0) candidates.push(toDateKey(addMonthsToDate(p.openedAt, p.paoMonths)));
  if (!candidates.length) return null;
  return candidates.sort()[0];
}

export type ExpiryStatus = { state: "expired" | "soon" | "ok"; daysLeft: number; date: string } | null;

export function expiryStatus(expiresOn: string | null, today: string, soonDays = 30): ExpiryStatus {
  if (!expiresOn) return null;
  const daysLeft = daysBetween(today, expiresOn);
  return {
    state: daysLeft < 0 ? "expired" : daysLeft <= soonDays ? "soon" : "ok",
    daysLeft,
    date: expiresOn,
  };
}

// ---------------------------------------------------------------------------
// Journal vocab
// ---------------------------------------------------------------------------

export const CONCERNS = [
  "BREAKOUT",
  "DRYNESS",
  "OILINESS",
  "REDNESS",
  "IRRITATION",
  "DARK_SPOTS",
  "DULLNESS",
  "SENSITIVITY",
] as const;

export type Concern = (typeof CONCERNS)[number];

export const CONCERN_LABELS: Record<Concern, string> = {
  BREAKOUT: "Breakouts",
  DRYNESS: "Dryness",
  OILINESS: "Oiliness",
  REDNESS: "Redness",
  IRRITATION: "Irritation / stinging",
  DARK_SPOTS: "Dark spots",
  DULLNESS: "Dullness",
  SENSITIVITY: "Sensitivity",
};

export function parseConcerns(value: unknown): Concern[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is Concern => typeof v === "string" && (CONCERNS as readonly string[]).includes(v));
}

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
