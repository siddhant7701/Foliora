// Built-in theme (layout) + palette (color) catalog.
import { CUSTOM_DESIGNS } from "./customDesigns.generated.js";

export const BUILTIN_THEMES = [
  { id: "aurora", name: "Aurora", desc: "Glassy · gradient hero", defaultMode: "dark" },
  { id: "minimal", name: "Minimal", desc: "Clean · lots of space", defaultMode: "light" },
  { id: "terminal", name: "Terminal", desc: "Monospace · dev console", defaultMode: "dark" },
  { id: "editorial", name: "Editorial", desc: "Serif · magazine feel", defaultMode: "light" },
];

// Built-in themes first, then any owner-added custom designs.
export const THEMES = [...BUILTIN_THEMES, ...CUSTOM_DESIGNS];

export const PALETTES = [
  { id: "violet", name: "Violet", accent: "#7c5cff", accent2: "#22d3ee" },
  { id: "ocean", name: "Ocean", accent: "#3b82f6", accent2: "#06b6d4" },
  { id: "sunset", name: "Sunset", accent: "#f97316", accent2: "#ec4899" },
  { id: "emerald", name: "Emerald", accent: "#10b981", accent2: "#84cc16" },
  { id: "rose", name: "Rose", accent: "#f43f5e", accent2: "#fb7185" },
  { id: "slate", name: "Graphite", accent: "#64748b", accent2: "#94a3b8" },
];

export const getTheme = (id) => THEMES.find((t) => t.id === id) || THEMES[0];
export const getPalette = (id) => PALETTES.find((p) => p.id === id) || PALETTES[0];
export const isCustomTheme = (id) => CUSTOM_DESIGNS.some((d) => d.id === id);
export const getCustomCss = (id) => CUSTOM_DESIGNS.find((d) => d.id === id)?.css || "";
