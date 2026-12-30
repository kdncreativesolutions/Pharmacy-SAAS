import type { ShopTemplate } from "./types";

export interface ThemeConfig {
  id: ShopTemplate;
  name: string;
  subtitle: string;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchBg: string;
  headerBgStyle: string;
  headerTextStyle: string;
  headerMutedStyle: string;
  footerBgStyle: string;
  footerTextStyle: string;
  footerAccentStyle: string;
  dateBadgeBg: string;
  dateBadgeText: string;
  pageBg: string;
  wrapper: string;
  header: string;
  headerMuted: string;
  badge: string;
  dateBadge: string;
  card: string;
  accentText: string;
  accentBg: string;
  accentHover: string;
  activeFilter: string;
  footer: string;
  footerAccent: string;
  qrBorder: string;
  qrBadge: string;
  minimalHeader?: boolean;
}

export const SHOP_THEMES: Record<ShopTemplate, ThemeConfig> = {
  emerald: {
    id: "emerald",
    name: "Green Medical",
    subtitle: "Classic green pharmacy theme",
    swatchPrimary: "#047857",
    swatchSecondary: "#10b981",
    swatchBg: "#ecfdf5",
    headerBgStyle: "linear-gradient(135deg, #064e3b 0%, #065f46 50%, #047857 100%)",
    headerTextStyle: "#ffffff",
    headerMutedStyle: "#d1fae5",
    footerBgStyle: "#022c22",
    footerTextStyle: "#d1fae5",
    footerAccentStyle: "#6ee7b7",
    dateBadgeBg: "#d1fae5",
    dateBadgeText: "#064e3b",
    pageBg: "bg-emerald-50",
    wrapper: "bg-white border-emerald-100 shadow-lg rounded-3xl",
    header: "bg-emerald-800 text-white",
    headerMuted: "text-emerald-100",
    badge: "bg-white/15 text-emerald-50 border-white/25",
    dateBadge: "bg-emerald-100 text-emerald-900 border-emerald-300",
    card: "bg-white border-slate-200 shadow-sm rounded-2xl",
    accentText: "text-emerald-700",
    accentBg: "bg-emerald-700",
    accentHover: "hover:bg-emerald-800",
    activeFilter: "bg-emerald-700 text-white border-emerald-700",
    footer: "bg-emerald-950 text-emerald-100",
    footerAccent: "text-emerald-300",
    qrBorder: "border-emerald-700",
    qrBadge: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  navy: {
    id: "navy",
    name: "Dark Blue Hospital",
    subtitle: "Professional navy & sky blue",
    swatchPrimary: "#0f172a",
    swatchSecondary: "#0284c7",
    swatchBg: "#f0f9ff",
    headerBgStyle: "linear-gradient(135deg, #020617 0%, #0f172a 55%, #0c4a6e 100%)",
    headerTextStyle: "#ffffff",
    headerMutedStyle: "#bae6fd",
    footerBgStyle: "#020617",
    footerTextStyle: "#e2e8f0",
    footerAccentStyle: "#38bdf8",
    dateBadgeBg: "#e0f2fe",
    dateBadgeText: "#0c4a6e",
    pageBg: "bg-slate-100",
    wrapper: "bg-white border-slate-200 shadow-lg rounded-2xl",
    header: "bg-slate-900 text-white border-b-4 border-sky-500",
    headerMuted: "text-sky-100",
    badge: "bg-sky-500/20 text-sky-100 border-sky-400/35",
    dateBadge: "bg-sky-100 text-sky-950 border-sky-300",
    card: "bg-white border-slate-200 shadow-sm rounded-xl",
    accentText: "text-sky-800",
    accentBg: "bg-slate-900",
    accentHover: "hover:bg-slate-800",
    activeFilter: "bg-slate-900 text-white border-slate-900",
    footer: "bg-slate-950 text-slate-200",
    footerAccent: "text-sky-400",
    qrBorder: "border-slate-900",
    qrBadge: "bg-sky-50 text-sky-900 border-sky-200",
  },
  teal: {
    id: "teal",
    name: "Light Teal Clinic",
    subtitle: "Calm aqua & teal clinic look",
    swatchPrimary: "#0f766e",
    swatchSecondary: "#14b8a6",
    swatchBg: "#f0fdfa",
    headerBgStyle: "linear-gradient(135deg, #115e59 0%, #0f766e 55%, #0e7490 100%)",
    headerTextStyle: "#ffffff",
    headerMutedStyle: "#ccfbf1",
    footerBgStyle: "#042f2e",
    footerTextStyle: "#ccfbf1",
    footerAccentStyle: "#5eead4",
    dateBadgeBg: "#ccfbf1",
    dateBadgeText: "#134e4a",
    pageBg: "bg-teal-50",
    wrapper: "bg-white border-teal-100 shadow-lg rounded-3xl",
    header: "bg-teal-700 text-white",
    headerMuted: "text-teal-50",
    badge: "bg-white/15 text-teal-50 border-white/25",
    dateBadge: "bg-teal-100 text-teal-950 border-teal-300",
    card: "bg-white border-teal-100 shadow-sm rounded-2xl",
    accentText: "text-teal-700",
    accentBg: "bg-teal-700",
    accentHover: "hover:bg-teal-800",
    activeFilter: "bg-teal-700 text-white border-teal-700",
    footer: "bg-teal-950 text-teal-100",
    footerAccent: "text-teal-300",
    qrBorder: "border-teal-700",
    qrBadge: "bg-teal-50 text-teal-800 border-teal-200",
  },
  saffron: {
    id: "saffron",
    name: "Orange Storefront",
    subtitle: "Warm saffron & orange theme",
    swatchPrimary: "#c2410c",
    swatchSecondary: "#f59e0b",
    swatchBg: "#fff7ed",
    headerBgStyle: "linear-gradient(135deg, #9a3412 0%, #c2410c 55%, #d97706 100%)",
    headerTextStyle: "#ffffff",
    headerMutedStyle: "#ffedd5",
    footerBgStyle: "#1c1917",
    footerTextStyle: "#ffedd5",
    footerAccentStyle: "#fbbf24",
    dateBadgeBg: "#fef3c7",
    dateBadgeText: "#78350f",
    pageBg: "bg-orange-50",
    wrapper: "bg-white border-orange-100 shadow-lg rounded-3xl",
    header: "bg-orange-700 text-white",
    headerMuted: "text-orange-50",
    badge: "bg-white/15 text-amber-50 border-white/30",
    dateBadge: "bg-amber-100 text-orange-950 border-amber-300",
    card: "bg-white border-orange-100 shadow-sm rounded-2xl",
    accentText: "text-orange-700",
    accentBg: "bg-orange-700",
    accentHover: "hover:bg-orange-800",
    activeFilter: "bg-orange-700 text-white border-orange-700",
    footer: "bg-stone-950 text-orange-100",
    footerAccent: "text-amber-400",
    qrBorder: "border-orange-700",
    qrBadge: "bg-orange-50 text-orange-800 border-orange-200",
  },
  indigo: {
    id: "indigo",
    name: "Royal Blue Care",
    subtitle: "Modern indigo pharmacy look",
    swatchPrimary: "#4338ca",
    swatchSecondary: "#6366f1",
    swatchBg: "#eef2ff",
    headerBgStyle: "linear-gradient(135deg, #312e81 0%, #3730a3 55%, #1d4ed8 100%)",
    headerTextStyle: "#ffffff",
    headerMutedStyle: "#e0e7ff",
    footerBgStyle: "#1e1b4b",
    footerTextStyle: "#e0e7ff",
    footerAccentStyle: "#a5b4fc",
    dateBadgeBg: "#e0e7ff",
    dateBadgeText: "#1e1b4b",
    pageBg: "bg-indigo-50",
    wrapper: "bg-white border-indigo-100 shadow-lg rounded-3xl",
    header: "bg-indigo-800 text-white",
    headerMuted: "text-indigo-100",
    badge: "bg-white/15 text-indigo-50 border-white/25",
    dateBadge: "bg-indigo-100 text-indigo-950 border-indigo-300",
    card: "bg-white border-indigo-100 shadow-sm rounded-2xl",
    accentText: "text-indigo-700",
    accentBg: "bg-indigo-700",
    accentHover: "hover:bg-indigo-800",
    activeFilter: "bg-indigo-700 text-white border-indigo-700",
    footer: "bg-indigo-950 text-indigo-100",
    footerAccent: "text-indigo-300",
    qrBorder: "border-indigo-700",
    qrBadge: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  minimal: {
    id: "minimal",
    name: "Black & White Simple",
    subtitle: "Clean high-contrast fast layout",
    swatchPrimary: "#18181b",
    swatchSecondary: "#52525b",
    swatchBg: "#fafafa",
    headerBgStyle: "#ffffff",
    headerTextStyle: "#0f172a",
    headerMutedStyle: "#475569",
    footerBgStyle: "#0f172a",
    footerTextStyle: "#e2e8f0",
    footerAccentStyle: "#ffffff",
    dateBadgeBg: "#0f172a",
    dateBadgeText: "#ffffff",
    pageBg: "bg-white",
    wrapper: "bg-white border-2 border-slate-900 rounded-xl",
    header: "bg-white text-slate-900 border-b-2 border-slate-900",
    headerMuted: "text-slate-600",
    badge: "bg-slate-100 text-slate-900 border-slate-300",
    dateBadge: "bg-slate-900 text-white border-slate-900",
    card: "bg-white border-slate-300 rounded-lg",
    accentText: "text-slate-900",
    accentBg: "bg-slate-900",
    accentHover: "hover:bg-slate-800",
    activeFilter: "bg-slate-900 text-white border-slate-900",
    footer: "bg-slate-900 text-slate-200",
    footerAccent: "text-white",
    qrBorder: "border-slate-900",
    qrBadge: "bg-slate-100 text-slate-900 border-slate-300",
    minimalHeader: true,
  },
};

export const THEME_LIST: ThemeConfig[] = Object.values(SHOP_THEMES);

export function getShopTheme(template: string | undefined): ThemeConfig {
  return SHOP_THEMES[(template as ShopTemplate) || "emerald"] || SHOP_THEMES.emerald;
}
