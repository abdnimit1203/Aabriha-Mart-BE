// Derives a darker "strong" shade from a single admin-picked hex color —
// the admin only ever picks one color; the app needs two (base + a darker
// variant for hover/emphasis, matching the existing --primary/--primary-strong
// pair), so this is computed rather than asking for two coordinated shades.
const HEX_RE = /^#([0-9a-fA-F]{6})$/;

export function isValidHexColor(value: string): boolean {
  return HEX_RE.test(value);
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[r, g, b].map((v) => clamp(v).toString(16).padStart(2, "0")).join("")}`;
}

/** Darkens a hex color by a fraction (0-1) toward black — simple, dependency-free,
 * good enough for a UI accent shade (not color-accurate design work). */
export function darken(hex: string, amount = 0.25): string {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r * (1 - amount), g * (1 - amount), b * (1 - amount));
}
