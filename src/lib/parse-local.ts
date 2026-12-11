import type { MaterialId } from "./materials";
import type { DayId, SlotId } from "./types";

/**
 * Offline fallback parser for typed or spoken requests (Bangla + English).
 * Used only when the AI service is unavailable, and labelled as such in the UI.
 * It is a simple keyword matcher — not AI.
 */

const KEYWORDS: [MaterialId, RegExp][] = [
  ["glass", /(কাচ|কাঁচ|glass)/i],
  ["copper_brass", /(তামা|পিতল|copper|brass|wire)/i],
  ["aluminium", /(অ্যালুমিনিয়াম|এলুমিনিয়াম|অ্যালুমিনিয়ামের|ক্যান|aluminium|aluminum|\bcans?\b)/i],
  ["ewaste", /(মোবাইল|ফোন|টিভি|ল্যাপটপ|কম্পিউটার|ইলেকট্রনিক|phone|\btv\b|laptop|computer|electronic)/i],
  ["iron", /(লোহা|স্টিল|রড|iron|steel|\brod\b)/i],
  ["cardboard", /(কার্টন|কার্ডবোর্ড|বাক্স|carton|cardboard|\bbox(es)?\b)/i],
  ["mixed_paper", /(বই|খাতা|অফিস|book|notebook|office paper|copies)/i],
  ["newspaper", /(পেপার|পত্রিকা|খবরের কাগজ|কাগজ|newspaper|paper)/i],
  ["pet_bottle", /(বোতল|bottle)/i],
  ["hard_plastic", /(বালতি|চেয়ার|প্লাস্টিক|bucket|chair|plastic)/i],
];

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const NUMBER_WORDS: Record<string, number> = {
  এক: 1, দুই: 2, তিন: 3, চার: 4, পাঁচ: 5, ছয়: 6, সাত: 7, আট: 8, নয়: 9, দশ: 10, বিশ: 20,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20,
  half: 0.5, আধা: 0.5,
};

export interface LocalParseResult {
  items: { material: MaterialId; kgMin: number; kgMax: number }[];
  day: DayId | null;
  slot: SlotId | null;
}

export function toLatinDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}

export function parseLocal(input: string): LocalParseResult {
  const text = toLatinDigits(input);
  const clauses = text.split(/[,،।;\n]| and | আর | ও | এবং /i).map((c) => c.trim()).filter(Boolean);
  const found = new Map<MaterialId, { kgMin: number; kgMax: number }>();

  for (const clause of clauses) {
    const material = KEYWORDS.find(([, re]) => re.test(clause))?.[0];
    if (!material) continue;
    const kg = readKg(clause);
    const prev = found.get(material);
    const next = kg ?? { kgMin: 1, kgMax: 3 };
    found.set(material, prev ? { kgMin: prev.kgMin + next.kgMin, kgMax: prev.kgMax + next.kgMax } : next);
  }

  return {
    items: [...found.entries()].map(([material, kg]) => ({ material, ...kg })),
    day: /(কাল|আগামীকাল|tomorrow)/i.test(text) ? "tomorrow" : /(আজ|today|tonight)/i.test(text) ? "today" : null,
    slot: /(সন্ধ্যা|evening)/i.test(text)
      ? "s17"
      : /(বিকাল|বিকেল|afternoon)/i.test(text)
        ? "s15"
        : /(দুপুর|noon|midday)/i.test(text)
          ? "s11"
          : /(সকাল|morning)/i.test(text)
            ? "s09"
            : null,
  };
}

function readKg(clause: string): { kgMin: number; kgMax: number } | null {
  const unit = "(?:কে\\s*জি|কেজি|কিলো|kg|kgs|kilo|kilos|kilogram)";
  const digit = clause.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(?:-|to|থেকে)?\\s*(\\d+(?:\\.\\d+)?)?\\s*${unit}`, "i"));
  if (digit) {
    const a = parseFloat(digit[1]);
    const b = digit[2] ? parseFloat(digit[2]) : a;
    return { kgMin: Math.min(a, b), kgMax: Math.max(a, b) };
  }
  const word = clause.match(new RegExp(`(${Object.keys(NUMBER_WORDS).join("|")})\\s*${unit}`, "i"));
  if (word) {
    const n = NUMBER_WORDS[word[1].toLowerCase()] ?? NUMBER_WORDS[word[1]];
    if (n) return { kgMin: n, kgMax: n };
  }
  return null;
}
