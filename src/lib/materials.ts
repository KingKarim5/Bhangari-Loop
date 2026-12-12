/**
 * Materials a bhangariwala (scrap collector) typically buys in Dhaka.
 *
 * RATES ARE SAMPLE VALUES. Replace `ratePerKg` with rates collected from
 * local collectors before a demo, and update RATES_UPDATED / RATES_SOURCE.
 * The UI always labels these as sample rates until RATES_ARE_VERIFIED is true.
 */

export const MATERIAL_IDS = [
  "newspaper",
  "mixed_paper",
  "cardboard",
  "pet_bottle",
  "hard_plastic",
  "iron",
  "aluminium",
  "copper_brass",
  "glass",
  "ewaste",
] as const;

export type MaterialId = (typeof MATERIAL_IDS)[number];

export interface Material {
  id: MaterialId;
  en: string;
  bn: string;
  /** Sample price in BDT per kg (low end, high end). */
  ratePerKg: [number, number];
  /**
   * Sample price per kg a scrap shop (bhangari dokan) pays the collector.
   * Used only for the collector's estimated earnings; always labelled as an estimate.
   */
  shopRatePerKg: number;
  /** Short tip on how to get a better price. */
  tipEn: string;
  tipBn: string;
  color: string;
  emoji: string;
}

export const RATES_ARE_VERIFIED = false;
export const RATES_UPDATED = "11 Dec 2026";
export const RATES_SOURCE_EN = "Sample rates for the prototype — to be replaced with rates from local collectors.";
export const RATES_SOURCE_BN = "প্রোটোটাইপের নমুনা দর — স্থানীয় ভাঙারিওয়ালাদের কাছ থেকে নেওয়া দর দিয়ে বদলানো হবে।";

export const MATERIALS: Record<MaterialId, Material> = {
  newspaper: {
    id: "newspaper",
    en: "Newspaper",
    bn: "পুরনো পত্রিকা",
    ratePerKg: [25, 32],
    shopRatePerKg: 38,
    tipEn: "Keep it dry and folded flat. Wet paper sells for less.",
    tipBn: "শুকনো ও ভাঁজ করে রাখুন। ভেজা কাগজের দাম কম।",
    color: "#C9A66B",
    emoji: "📰",
  },
  mixed_paper: {
    id: "mixed_paper",
    en: "Books & office paper",
    bn: "বই-খাতা ও অফিস কাগজ",
    ratePerKg: [16, 22],
    shopRatePerKg: 27,
    tipEn: "Remove plastic covers and spiral bindings.",
    tipBn: "প্লাস্টিকের মলাট ও স্পাইরাল খুলে ফেলুন।",
    color: "#B08D57",
    emoji: "📚",
  },
  cardboard: {
    id: "cardboard",
    en: "Cardboard",
    bn: "কার্টন / কার্ডবোর্ড",
    ratePerKg: [12, 18],
    shopRatePerKg: 22,
    tipEn: "Flatten boxes and remove tape. Greasy pizza boxes don't sell.",
    tipBn: "বাক্স চ্যাপ্টা করুন, টেপ খুলুন। তেলচিটে বাক্স বিক্রি হয় না।",
    color: "#A47148",
    emoji: "📦",
  },
  pet_bottle: {
    id: "pet_bottle",
    en: "Plastic bottles (PET)",
    bn: "প্লাস্টিকের বোতল",
    ratePerKg: [25, 35],
    shopRatePerKg: 42,
    tipEn: "Empty and crush them. Caps can stay on.",
    tipBn: "খালি করে চেপে রাখুন। ঢাকনা থাকলেও চলবে।",
    color: "#2E86AB",
    emoji: "🧴",
  },
  hard_plastic: {
    id: "hard_plastic",
    en: "Hard plastic (buckets, chairs)",
    bn: "শক্ত প্লাস্টিক (বালতি, চেয়ার)",
    ratePerKg: [18, 26],
    shopRatePerKg: 32,
    tipEn: "Separate from soft bags. Thin polythene usually doesn't sell.",
    tipBn: "পলিথিন আলাদা রাখুন। পাতলা পলিথিন সাধারণত বিক্রি হয় না।",
    color: "#3D9BC1",
    emoji: "🪣",
  },
  iron: {
    id: "iron",
    en: "Iron & steel",
    bn: "লোহা ও স্টিল",
    ratePerKg: [40, 55],
    shopRatePerKg: 62,
    tipEn: "Remove wood or plastic parts to get the full metal rate.",
    tipBn: "কাঠ বা প্লাস্টিকের অংশ খুললে পুরো দাম পাবেন।",
    color: "#6B7A86",
    emoji: "🔩",
  },
  aluminium: {
    id: "aluminium",
    en: "Aluminium (cans, pots)",
    bn: "অ্যালুমিনিয়াম (ক্যান, হাঁড়ি)",
    ratePerKg: [120, 160],
    shopRatePerKg: 185,
    tipEn: "Crush cans and keep them separate from iron.",
    tipBn: "ক্যান চেপে রাখুন, লোহা থেকে আলাদা রাখুন।",
    color: "#94A3B0",
    emoji: "🥫",
  },
  copper_brass: {
    id: "copper_brass",
    en: "Copper & brass",
    bn: "তামা ও পিতল",
    ratePerKg: [550, 750],
    shopRatePerKg: 820,
    tipEn: "Strip wire insulation if you can — bare copper pays most.",
    tipBn: "তারের প্লাস্টিক ছাড়ালে তামার দাম সবচেয়ে বেশি।",
    color: "#B87333",
    emoji: "🪙",
  },
  glass: {
    id: "glass",
    en: "Glass bottles",
    bn: "কাচের বোতল",
    ratePerKg: [2, 5],
    shopRatePerKg: 7,
    tipEn: "Whole bottles only. Broken glass usually doesn't sell.",
    tipBn: "শুধু আস্ত বোতল। ভাঙা কাচ সাধারণত বিক্রি হয় না।",
    color: "#3BA99C",
    emoji: "🍾",
  },
  ewaste: {
    id: "ewaste",
    en: "E-waste (old electronics)",
    bn: "ই-বর্জ্য (পুরনো ইলেকট্রনিক্স)",
    ratePerKg: [30, 80],
    shopRatePerKg: 95,
    tipEn: "Keep devices whole. Remove batteries and hand them in separately.",
    tipBn: "যন্ত্র আস্ত রাখুন। ব্যাটারি আলাদা করে দিন।",
    color: "#6D597A",
    emoji: "📱",
  },
};

export const NOT_SELLABLE_EN = [
  "Greasy food boxes and used tissue",
  "Thin polythene bags and chip packets",
  "Broken glass and ceramics",
  "Batteries mixed with other scrap",
];
export const NOT_SELLABLE_BN = [
  "তেলচিটে খাবারের বাক্স ও ব্যবহৃত টিস্যু",
  "পাতলা পলিথিন ও চিপসের প্যাকেট",
  "ভাঙা কাচ ও সিরামিক",
  "অন্য জিনিসের সাথে মেশানো ব্যাটারি",
];

export function isMaterialId(value: string): value is MaterialId {
  return (MATERIAL_IDS as readonly string[]).includes(value);
}
