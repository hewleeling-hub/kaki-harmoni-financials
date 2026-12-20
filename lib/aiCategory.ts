// Intelligence Layer v1 — rule-based expense categorisation (docs/INTELLIGENCE_LAYER.md).
// Keyword match on vendor + description. "AI" is additive: the core works without it.
// Later this is swapped for an LLM call; the shape of the output stays the same.

import { EXPENSE_CATEGORIES } from "./constants";

const RULES: { category: (typeof EXPENSE_CATEGORIES)[number]; keywords: string[] }[] = [
  {
    category: "ice_cream",
    keywords: ["ice cream", "ice-cream", "magnum", "cornetto", "wall's", "walls", "paddle pop"],
  },
  {
    category: "cost_of_goods",
    keywords: ["coffee", "bean", "milk", "syrup", "tea", "stock", "ingredient"],
  },
  {
    category: "supplies",
    keywords: ["towel", "disinfect", "clean", "soap", "tissue", "glove", "supply", "supplies", "scrub"],
  },
  // Ahead of `maintenance` deliberately: matching is first-hit-wins, and the
  // maintenance rule's "part", "spare" and "service" would swallow every one of
  // these before this rule was ever reached.
  {
    category: "maintenance_consumables",
    keywords: [
      "descal", "lubricant", "grease", "o-ring", "oring", "sealant", "silicone",
      "wd-40", "wd40", "washer", "gasket", "filter cartridge", "replacement filter",
    ],
  },
  {
    category: "maintenance",
    keywords: ["repair", "fix", "service", "machine", "spare", "part", "hardware", "maintenance"],
  },
  {
    category: "utilities",
    keywords: ["electric", "water bill", "wifi", "internet", "utility", "tnb", "phone", "gas"],
  },
  {
    category: "rent",
    keywords: ["rent", "lease", "rental"],
  },
  // Before `equipment`: that rule's "furniture", "chair" and "table" would
  // otherwise claim a decorative cushion or a display table.
  {
    category: "shop_decoration",
    keywords: [
      "decor", "ornament", "festive", "christmas", "raya", "deepavali",
      "lantern", "fairy light", "artificial plant", "vase", "wall art",
      "picture frame", "bunting", "garland", "wreath",
    ],
  },
  {
    category: "equipment",
    keywords: [
      "furniture", "chair", "table", "desk", "stool", "bookcase", "cabinet",
      "shelf", "equipment", "appliance", "machine", "aircond", "heater",
    ],
  },
  {
    category: "marketing",
    keywords: [
      "marketing", "advert", "ad ", "ads", "flyer", "promo", "signage",
      "banner", "facebook", "instagram", "social", "campaign",
    ],
  },
  {
    category: "wages",
    keywords: ["wage", "salary", "payroll", "allowance", "commission", "staff pay"],
  },
  {
    category: "petrol",
    keywords: ["petrol", "fuel", "shell", "petronas", "caltex", "bhp", "petron"],
  },
  {
    category: "medical_expenses",
    keywords: ["clinic", "klinik", "poliklinik", "doctor", "medical", "medication", "consultation", "pharmacy", "hospital"],
  },
  {
    category: "toll",
    keywords: ["toll", "touch n go", "touch 'n go", "tng", "smarttag", "smart tag", "plus highway"],
  },
  {
    category: "meals",
    keywords: [
      "meal", "food", "lunch", "dinner", "breakfast", "makan", "restaurant",
      "cafe", "kopitiam", "mamak", "kfc", "mcd", "mcdonald",
    ],
  },
  {
    category: "transport",
    keywords: [
      "grab", "delivery", "courier", "parking", "transport", "lorry", "van",
      "shipping", "postage",
    ],
  },
];

export type CategorySuggestion = {
  ai_category: string;
  ai_category_source: string;
  ai_category_confidence: number;
  ai_category_review_status: string;
};

export function suggestExpenseCategory(
  vendor: string,
  description?: string | null,
): CategorySuggestion {
  const hay = `${vendor} ${description ?? ""}`.toLowerCase();
  for (const rule of RULES) {
    const hit = rule.keywords.find((k) => hay.includes(k));
    if (hit) {
      return {
        ai_category: rule.category,
        ai_category_source: "keyword-match-v1",
        ai_category_confidence: 0.85,
        ai_category_review_status: "unreviewed",
      };
    }
  }
  return {
    ai_category: "other",
    ai_category_source: "keyword-match-v1",
    ai_category_confidence: 0.3,
    ai_category_review_status: "unreviewed",
  };
}
