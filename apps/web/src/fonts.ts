import { Playfair_Display, Jost, Fraunces, Manrope, Cormorant_Garamond, Nunito_Sans } from "next/font/google";

/**
 * Google Fonts loading for apps/web. Which pair a merchant uses comes from
 * the schema's theme.fontPairId + the shared FONT_PAIRS registry
 * (@growly/shared); this file only loads the families and exposes the CSS
 * variables the registry points at. One const per family (next/font rule).
 */
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-cormorant", display: "swap" });
const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });

export const fontVariableClassNames = [playfair, jost, fraunces, manrope, cormorant, nunito]
  .map((f) => f.variable)
  .join(" ");
