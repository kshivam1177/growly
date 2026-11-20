/**
 * Theme presets — the ONLY way a merchant changes how their site looks.
 * Merchants pick a palette key + font pair key; the public template turns
 * them into CSS variables. No freeform colours/fonts/CSS anywhere.
 */
export interface Palette {
  key: string;
  label: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  primary: string;
  primaryInk: string;
  accent: string;
  line: string;
}

export const PALETTES: Palette[] = [
  {
    key: "rosewood", label: "Rosewood & Cream",
    bg: "#faf6f0", surface: "#fffdf9", ink: "#2b1a1e", muted: "#7c6a6e",
    primary: "#77253d", primaryInk: "#fdf3ec", accent: "#c19a3f", line: "#e7dcd2",
  },
  {
    key: "marigold", label: "Marigold & Ivory",
    bg: "#fbf7ec", surface: "#fffef8", ink: "#2e2410", muted: "#857650",
    primary: "#b06f09", primaryInk: "#fff8e6", accent: "#7a4a21", line: "#eadfc2",
  },
  {
    key: "sage", label: "Sage & Stone",
    bg: "#f4f6f1", surface: "#fcfdfa", ink: "#1f2a22", muted: "#68766b",
    primary: "#3f6148", primaryInk: "#eef5ee", accent: "#b08945", line: "#dde4d8",
  },
  {
    key: "kohl", label: "Kohl & Champagne",
    bg: "#f6f4f1", surface: "#fdfcf9", ink: "#17171a", muted: "#6f6d72",
    primary: "#232328", primaryInk: "#f3ead8", accent: "#a5813f", line: "#e2ded6",
  },
  {
    key: "lotus", label: "Lotus & Rose Water",
    bg: "#faf3f2", surface: "#fffafa", ink: "#331e24", muted: "#8a6f74",
    primary: "#9c4356", primaryInk: "#fdf0ee", accent: "#57755a", line: "#ecdcd8",
  },
];

export interface FontPair {
  key: string;
  label: string;
  displayVar: string; // CSS variable defined in config/fonts.ts
  bodyVar: string;
}

export const FONT_PAIRS: FontPair[] = [
  { key: "classic-serif", label: "Classic — Playfair Display + Jost", displayVar: "var(--font-playfair)", bodyVar: "var(--font-jost)" },
  { key: "editorial", label: "Editorial — Fraunces + Manrope", displayVar: "var(--font-fraunces)", bodyVar: "var(--font-manrope)" },
  { key: "soft", label: "Soft — Cormorant Garamond + Nunito Sans", displayVar: "var(--font-cormorant)", bodyVar: "var(--font-nunito)" },
];

export const HERO_STYLES = [
  { key: "editorial", label: "Editorial — big type, image right" },
  { key: "centred", label: "Centred — type over image" },
  { key: "split-band", label: "Split band — colour block + image" },
] as const;

export function getPalette(key: string): Palette {
  return PALETTES.find((p) => p.key === key) ?? PALETTES[0];
}
export function getFontPair(key: string): FontPair {
  return FONT_PAIRS.find((f) => f.key === key) ?? FONT_PAIRS[0];
}
