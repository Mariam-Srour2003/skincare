/**
 * Lightweight routine checks based on product names and the "key ingredients"
 * the user enters. These are general guidelines, not medical advice.
 */

export type ActiveGroup = "retinoid" | "aha" | "bha" | "bpo" | "vitc" | "spf";

const GROUP_KEYWORDS: Record<ActiveGroup, string[]> = {
  retinoid: ["retinol", "retinal", "retinaldehyde", "retinyl", "retinoid", "adapalene", "differin", "tretinoin", "tazarotene", "trifarotene"],
  aha: ["glycolic", "lactic acid", "mandelic", "aha", "alpha hydroxy"],
  bha: ["salicylic", "bha", "beta hydroxy"],
  bpo: ["benzoyl peroxide"],
  vitc: ["ascorbic", "vitamin c", "ascorbyl", "ethyl ascorbic"],
  spf: ["spf", "sunscreen", "sunblock", "zinc oxide", "titanium dioxide", "avobenzone", "uvfilter", "uv filter"],
};

export const GROUP_LABELS: Record<ActiveGroup, string> = {
  retinoid: "Retinoid",
  aha: "AHA",
  bha: "BHA",
  bpo: "Benzoyl peroxide",
  vitc: "Vitamin C",
  spf: "SPF",
};

type ProductLike = {
  name: string;
  category?: string;
  keyIngredients?: string | null;
};

export function detectGroups(product: ProductLike): ActiveGroup[] {
  const text = `${product.name} ${product.keyIngredients ?? ""}`.toLowerCase();
  const groups = (Object.keys(GROUP_KEYWORDS) as ActiveGroup[]).filter((group) =>
    GROUP_KEYWORDS[group].some((kw) => new RegExp(`(^|[^a-z])${kw.replace(/ /g, "\\s*")}([^a-z]|$)`).test(text)),
  );
  if (product.category === "SUNSCREEN" && !groups.includes("spf")) groups.push("spf");
  return groups;
}

export function splitIngredients(value: string | null | undefined) {
  return (value ?? "")
    .split(/[,\n;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export type RoutineWarning = {
  level: "caution" | "tip";
  title: string;
  detail: string;
};

type Step = {
  product: ProductLike & {
    category: string;
    frequencyPerWeek?: number | null;
    asNeeded?: boolean;
    recommendation?: string | null;
    timeOfUse?: string;
  };
};

const PAIR_RULES: Array<{ a: ActiveGroup; b: ActiveGroup; title: string; detail: string }> = [
  {
    a: "retinoid",
    b: "aha",
    title: "Retinoid and AHA in the same routine",
    detail: "Both increase cell turnover. Together they often cause irritation; many people alternate nights instead.",
  },
  {
    a: "retinoid",
    b: "bha",
    title: "Retinoid and BHA in the same routine",
    detail: "This combination can over-dry and irritate. Consider using them on different nights.",
  },
  {
    a: "retinoid",
    b: "bpo",
    title: "Retinoid and benzoyl peroxide together",
    detail: "Both are drying. Benzoyl peroxide can also break down some retinoids such as tretinoin (adapalene is stable with it).",
  },
  {
    a: "retinoid",
    b: "vitc",
    title: "Vitamin C and a retinoid together",
    detail: "Usually better split up: vitamin C in the morning, the retinoid at night.",
  },
  {
    a: "aha",
    b: "bha",
    title: "Two exfoliating acids in one routine",
    detail: "AHA plus BHA in the same routine raises the risk of over-exfoliation. Watch for stinging or redness.",
  },
];

export function checkRoutine(period: "MORNING" | "NIGHT", steps: Step[], daysPerWeek = 7): RoutineWarning[] {
  const warnings: RoutineWarning[] = [];
  if (steps.length === 0) return warnings;

  for (const { product } of steps) {
    if (product.recommendation === "NOT_RECOMMENDED") {
      warnings.push({
        level: "caution",
        title: `${product.name} is marked not recommended`,
        detail: "You flagged this product as not recommended for you. Check whether it should be in this routine.",
      });
    }
    if (product.frequencyPerWeek && product.frequencyPerWeek < daysPerWeek && !product.asNeeded) {
      warnings.push({
        level: "tip",
        title: `${product.name} is meant for ${product.frequencyPerWeek} ${product.frequencyPerWeek === 1 ? "day" : "days"} a week`,
        detail: `This routine runs ${daysPerWeek === 7 ? "every day" : `${daysPerWeek} days a week`}. A separate routine for its days keeps you on schedule.`,
      });
    }
    if (product.timeOfUse && product.timeOfUse !== "BOTH" && product.timeOfUse !== period) {
      warnings.push({
        level: "tip",
        title: `${product.name} is set for ${product.timeOfUse === "NIGHT" ? "night" : "morning"} use`,
        detail: `It's in a ${period === "MORNING" ? "morning" : "night"} routine. Update the product or move it if that's intended.`,
      });
    }
  }

  const groupsPerStep = steps.map((s) => detectGroups(s.product));
  const all = new Set(groupsPerStep.flat());

  for (const rule of PAIR_RULES) {
    if (all.has(rule.a) && all.has(rule.b)) {
      warnings.push({ level: "caution", title: rule.title, detail: rule.detail });
    }
  }

  if (period === "MORNING") {
    if (all.has("retinoid")) {
      warnings.push({
        level: "caution",
        title: "Retinoid in the morning",
        detail: "Retinoids break down in sunlight and make skin more sun-sensitive. They're normally used at night.",
      });
    }
    const spfIndex = groupsPerStep.findIndex((g) => g.includes("spf"));
    if (spfIndex === -1) {
      warnings.push({
        level: "caution",
        title: "No sunscreen in this morning routine",
        detail: "Add an SPF as the last step, especially if you use retinoids or acids at night.",
      });
    } else if (spfIndex !== steps.length - 1) {
      warnings.push({
        level: "tip",
        title: "Sunscreen usually goes last",
        detail: "Apply SPF as the final step of your morning routine so it sits on top.",
      });
    }
  } else if (all.has("spf")) {
    warnings.push({
      level: "tip",
      title: "Sunscreen in a night routine",
      detail: "SPF isn't needed at night. You could swap it for a moisturizer.",
    });
  }

  const cleanserIndex = steps.findIndex((s) => s.product.category === "CLEANSER");
  if (cleanserIndex > 0) {
    warnings.push({
      level: "tip",
      title: "Cleanser isn't the first step",
      detail: "Cleansing first lets the other products go onto clean skin.",
    });
  }

  const moisturizerIndex = steps.findIndex((s) => s.product.category === "MOISTURIZER");
  const lastSerumIndex = steps.map((s) => s.product.category).lastIndexOf("SERUM");
  if (moisturizerIndex !== -1 && lastSerumIndex > moisturizerIndex) {
    warnings.push({
      level: "tip",
      title: "Serum after moisturizer",
      detail: "Thinner layers usually go first: serums before moisturizer.",
    });
  }

  return warnings;
}

/** Expiry from opening date and period-after-opening (months). */
export function expiryInfo(openedAt: Date | string | null | undefined, paoMonths: number | null | undefined, todayKey: string) {
  if (!openedAt || !paoMonths) return null;
  const opened = typeof openedAt === "string" ? new Date(`${openedAt.slice(0, 10)}T00:00:00.000Z`) : openedAt;
  const expires = new Date(Date.UTC(opened.getUTCFullYear(), opened.getUTCMonth() + paoMonths, opened.getUTCDate()));
  const today = new Date(`${todayKey}T00:00:00.000Z`);
  const daysLeft = Math.round((expires.getTime() - today.getTime()) / 86_400_000);
  const status: "expired" | "soon" | "ok" = daysLeft < 0 ? "expired" : daysLeft <= 30 ? "soon" : "ok";
  return { expiresKey: expires.toISOString().slice(0, 10), daysLeft, status };
}
