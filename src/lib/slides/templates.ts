export interface SlideTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  recommendedFor: string[];
  colors: {
    background: string;
    surface: string;
    surfaceAlt: string;
    textPrimary: string;
    textSecondary: string;
    primary: string;
    secondary: string;
    border: string;
    chartPalette: string[];
  };
  typography: {
    headingFont: string;
    bodyFont: string;
    pptHeadingFont: string;
    pptBodyFont: string;
    fontLabel: string;
    headingScale: "editorial" | "compact" | "bold";
  };
  designRules: {
    backgroundRule: "solid" | "subtle-grid" | "soft-gradient" | "editorial-band";
    imageTreatment: "rounded" | "framed" | "sharp" | "full-bleed";
    diagramStyle: "clean" | "technical" | "editorial" | "sketch";
    footerStyle: "minimal" | "bordered" | "pill";
    slideNumberStyle: "fraction" | "padded" | "badge";
    spacingScale: "airy" | "balanced" | "compact";
  };
  isDark: boolean;
  accentStyle: "bar" | "underline" | "pill" | "minimal" | "border-left";
}

export const SLIDE_TEMPLATES: SlideTemplate[] = [
  {
    id: "swiss-editorial",
    name: "Swiss Editorial",
    description: "Clean modernist typography, structured architectural grids, warm paper surface, and crisp editorial balance.",
    category: "Editorial",
    recommendedFor: ["Research", "Marketing", "General"],
    colors: {
      background: "#F8F8F5",
      surface: "#FFFFFF",
      surfaceAlt: "#EFECE6",
      textPrimary: "#17191D",
      textSecondary: "#5A5F69",
      primary: "#496BFF",
      secondary: "#56A69B",
      border: "#E2DFD7",
      chartPalette: ["#496BFF", "#56A69B", "#17191D", "#D97706", "#6366F1"],
    },
    typography: {
      headingFont: "var(--font-plus-jakarta), var(--font-inter), system-ui, sans-serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Calibri",
      pptBodyFont: "Calibri",
      fontLabel: "Plus Jakarta Sans + Inter",
      headingScale: "editorial",
    },
    designRules: {
      backgroundRule: "editorial-band",
      imageTreatment: "sharp",
      diagramStyle: "editorial",
      footerStyle: "bordered",
      slideNumberStyle: "padded",
      spacingScale: "airy",
    },
    isDark: false,
    accentStyle: "underline",
  },
  {
    id: "midnight-technology",
    name: "Midnight Technology",
    description: "Deep obsidian dark surfaces, restrained electric blue accents, telemetry grids, and crisp technical diagrams.",
    category: "Tech & Engineering",
    recommendedFor: ["Technology", "Research", "Project Presentation"],
    colors: {
      background: "#111318",
      surface: "#171B22",
      surfaceAlt: "#1E2430",
      textPrimary: "#F4F6FA",
      textSecondary: "#9AA2B1",
      primary: "#496BFF",
      secondary: "#56A69B",
      border: "#262D3B",
      chartPalette: ["#496BFF", "#56A69B", "#60A5FA", "#F59E0B", "#A78BFA"],
    },
    typography: {
      headingFont: "var(--font-manrope), var(--font-inter), system-ui, sans-serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Calibri",
      pptBodyFont: "Calibri",
      fontLabel: "Manrope + JetBrains Mono",
      headingScale: "bold",
    },
    designRules: {
      backgroundRule: "subtle-grid",
      imageTreatment: "rounded",
      diagramStyle: "technical",
      footerStyle: "minimal",
      slideNumberStyle: "badge",
      spacingScale: "balanced",
    },
    isDark: true,
    accentStyle: "pill",
  },
  {
    id: "academic-research",
    name: "Academic Research",
    description: "Scholarly ivory paper tone with structured citation bands, clear diagrams, and authoritative serif headings.",
    category: "Academic",
    recommendedFor: ["Academic", "Research", "Educational"],
    colors: {
      background: "#FCFBF7",
      surface: "#FFFFFF",
      surfaceAlt: "#F3EFE6",
      textPrimary: "#1C1917",
      textSecondary: "#57534E",
      primary: "#1D4ED8",
      secondary: "#0D9488",
      border: "#DCD7CD",
      chartPalette: ["#1D4ED8", "#0D9488", "#78716C", "#B45309", "#4338CA"],
    },
    typography: {
      headingFont: "Georgia, Cambria, 'Times New Roman', serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Georgia",
      pptBodyFont: "Calibri",
      fontLabel: "Georgia Serif + Inter",
      headingScale: "editorial",
    },
    designRules: {
      backgroundRule: "solid",
      imageTreatment: "framed",
      diagramStyle: "clean",
      footerStyle: "bordered",
      slideNumberStyle: "fraction",
      spacingScale: "balanced",
    },
    isDark: false,
    accentStyle: "underline",
  },
  {
    id: "modern-corporate",
    name: "Modern Corporate",
    description: "Executive slate-navy hierarchy built for board briefings, strategic reviews, and enterprise data charts.",
    category: "Enterprise",
    recommendedFor: ["Corporate", "Business", "Project Presentation"],
    colors: {
      background: "#F8FAFC",
      surface: "#FFFFFF",
      surfaceAlt: "#EFF4FF",
      textPrimary: "#0F172A",
      textSecondary: "#475569",
      primary: "#1E40AF",
      secondary: "#0F766E",
      border: "#CBD5E1",
      chartPalette: ["#1E40AF", "#0F766E", "#496BFF", "#64748B", "#0284C7"],
    },
    typography: {
      headingFont: "var(--font-plus-jakarta), var(--font-inter), system-ui, sans-serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Arial",
      pptBodyFont: "Arial",
      fontLabel: "Plus Jakarta Sans + Arial",
      headingScale: "bold",
    },
    designRules: {
      backgroundRule: "solid",
      imageTreatment: "rounded",
      diagramStyle: "clean",
      footerStyle: "bordered",
      slideNumberStyle: "fraction",
      spacingScale: "balanced",
    },
    isDark: false,
    accentStyle: "border-left",
  },
  {
    id: "minimalist-white",
    name: "Minimalist White",
    description: "Pure daylight canvas with whisper-thin hairline dividers, disciplined whitespace, and effortless scannability.",
    category: "Clean & Minimal",
    recommendedFor: ["Executive", "Corporate", "General"],
    colors: {
      background: "#FFFFFF",
      surface: "#FAFAFA",
      surfaceAlt: "#F4F4F5",
      textPrimary: "#17191D",
      textSecondary: "#6B7280",
      primary: "#496BFF",
      secondary: "#56A69B",
      border: "#E5E7EB",
      chartPalette: ["#496BFF", "#56A69B", "#374151", "#F59E0B", "#6366F1"],
    },
    typography: {
      headingFont: "var(--font-inter), system-ui, sans-serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Calibri",
      pptBodyFont: "Calibri",
      fontLabel: "Inter Geometric",
      headingScale: "editorial",
    },
    designRules: {
      backgroundRule: "solid",
      imageTreatment: "rounded",
      diagramStyle: "clean",
      footerStyle: "minimal",
      slideNumberStyle: "fraction",
      spacingScale: "airy",
    },
    isDark: false,
    accentStyle: "minimal",
  },
  {
    id: "premium-dark",
    name: "Premium Dark",
    description: "Sophisticated charcoal-ink presentation system with high-contrast highlights and restrained luminous accents.",
    category: "Executive Dark",
    recommendedFor: ["Business", "Technology", "Marketing"],
    colors: {
      background: "#0F1116",
      surface: "#171A21",
      surfaceAlt: "#1F242E",
      textPrimary: "#F8FAFC",
      textSecondary: "#9CA3AF",
      primary: "#5B7BFF",
      secondary: "#56A69B",
      border: "#2A303C",
      chartPalette: ["#5B7BFF", "#56A69B", "#93C5FD", "#F59E0B", "#C084FC"],
    },
    typography: {
      headingFont: "var(--font-plus-jakarta), var(--font-inter), system-ui, sans-serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Calibri",
      pptBodyFont: "Calibri",
      fontLabel: "Plus Jakarta Sans",
      headingScale: "bold",
    },
    designRules: {
      backgroundRule: "soft-gradient",
      imageTreatment: "rounded",
      diagramStyle: "clean",
      footerStyle: "minimal",
      slideNumberStyle: "padded",
      spacingScale: "airy",
    },
    isDark: true,
    accentStyle: "bar",
  },
  {
    id: "creative-infographic",
    name: "Creative Infographic",
    description: "Visual-first storytelling system pairing rich SVG illustrations, Lucide iconography, and vibrant teal-blue nodes.",
    category: "Visual Storytelling",
    recommendedFor: ["Educational", "Marketing", "General"],
    colors: {
      background: "#F5F7FA",
      surface: "#FFFFFF",
      surfaceAlt: "#E8F2F0",
      textPrimary: "#17191D",
      textSecondary: "#555B66",
      primary: "#496BFF",
      secondary: "#56A69B",
      border: "#DCE4EC",
      chartPalette: ["#496BFF", "#56A69B", "#F59E0B", "#EC4899", "#0EA5E9"],
    },
    typography: {
      headingFont: "var(--font-manrope), var(--font-inter), system-ui, sans-serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Calibri",
      pptBodyFont: "Calibri",
      fontLabel: "Manrope + Inter",
      headingScale: "bold",
    },
    designRules: {
      backgroundRule: "editorial-band",
      imageTreatment: "rounded",
      diagramStyle: "sketch",
      footerStyle: "pill",
      slideNumberStyle: "badge",
      spacingScale: "balanced",
    },
    isDark: false,
    accentStyle: "pill",
  },
  {
    id: "scientific-presentation",
    name: "Scientific Presentation",
    description: "Precision laboratory & empirical briefing canvas optimized for technical illustrations, process flows, and charts.",
    category: "Science & R&D",
    recommendedFor: ["Research", "Academic", "Project Presentation"],
    colors: {
      background: "#F7FAFC",
      surface: "#FFFFFF",
      surfaceAlt: "#EDF2F7",
      textPrimary: "#0F172A",
      textSecondary: "#475569",
      primary: "#0284C7",
      secondary: "#0D9488",
      border: "#CBD5E1",
      chartPalette: ["#0284C7", "#0D9488", "#496BFF", "#D97706", "#64748B"],
    },
    typography: {
      headingFont: "var(--font-inter), system-ui, sans-serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Calibri",
      pptBodyFont: "Calibri",
      fontLabel: "Inter + Tabular Mono",
      headingScale: "compact",
    },
    designRules: {
      backgroundRule: "subtle-grid",
      imageTreatment: "framed",
      diagramStyle: "technical",
      footerStyle: "bordered",
      slideNumberStyle: "padded",
      spacingScale: "compact",
    },
    isDark: false,
    accentStyle: "border-left",
  },
  {
    id: "modern-gradient",
    name: "Modern Gradient",
    description: "Restrained atmospheric washes and contemporary translucent card layers for product launches and keynotes.",
    category: "Contemporary",
    recommendedFor: ["Marketing", "Business", "Educational"],
    colors: {
      background: "#F4F6FB",
      surface: "#FFFFFF",
      surfaceAlt: "#EBF0FF",
      textPrimary: "#111318",
      textSecondary: "#4B5563",
      primary: "#496BFF",
      secondary: "#56A69B",
      border: "#D8E0F5",
      chartPalette: ["#496BFF", "#56A69B", "#6366F1", "#0EA5E9", "#F97316"],
    },
    typography: {
      headingFont: "var(--font-plus-jakarta), var(--font-inter), system-ui, sans-serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Calibri",
      pptBodyFont: "Calibri",
      fontLabel: "Plus Jakarta Sans",
      headingScale: "bold",
    },
    designRules: {
      backgroundRule: "soft-gradient",
      imageTreatment: "rounded",
      diagramStyle: "clean",
      footerStyle: "pill",
      slideNumberStyle: "fraction",
      spacingScale: "airy",
    },
    isDark: false,
    accentStyle: "pill",
  },
  {
    id: "consulting-style",
    name: "Consulting Style",
    description: "Structured executive layout engineered for action titles, synthesis takeaways, comparisons, and decision matrices.",
    category: "Strategy & Executive",
    recommendedFor: ["Business", "Corporate", "Project Presentation"],
    colors: {
      background: "#F8F8F5",
      surface: "#FFFFFF",
      surfaceAlt: "#EEF2F6",
      textPrimary: "#17191D",
      textSecondary: "#4B5563",
      primary: "#1E3A8A",
      secondary: "#56A69B",
      border: "#D1D5DB",
      chartPalette: ["#1E3A8A", "#56A69B", "#496BFF", "#6B7280", "#B45309"],
    },
    typography: {
      headingFont: "var(--font-manrope), var(--font-inter), system-ui, sans-serif",
      bodyFont: "var(--font-inter), system-ui, sans-serif",
      pptHeadingFont: "Arial",
      pptBodyFont: "Calibri",
      fontLabel: "Manrope + Calibri",
      headingScale: "compact",
    },
    designRules: {
      backgroundRule: "solid",
      imageTreatment: "sharp",
      diagramStyle: "editorial",
      footerStyle: "bordered",
      slideNumberStyle: "padded",
      spacingScale: "compact",
    },
    isDark: false,
    accentStyle: "bar",
  },
];

const LEGACY_TEMPLATE_ALIASES: Record<string, string> = {
  minimalist: "minimalist-white",
  "elegant-white": "minimalist-white",
  "corporate-professional": "modern-corporate",
  "modern-dark": "premium-dark",
  "technology-ai": "midnight-technology",
  "creative-gradient": "modern-gradient",
  editorial: "swiss-editorial",
  "data-visualization": "scientific-presentation",
  "startup-pitch-deck": "consulting-style",
};

export function normalizeTemplateId(id: string): string {
  return LEGACY_TEMPLATE_ALIASES[id] || id;
}

export function getTemplateById(id: string): SlideTemplate {
  const normalized = normalizeTemplateId(id);
  return SLIDE_TEMPLATES.find((t) => t.id === normalized) ?? SLIDE_TEMPLATES[0];
}

export function resolveSlideColors(
  templateId: string,
  customization?: { primaryColor?: string; secondaryColor?: string },
  overrides?: { backgroundColor?: string; primaryColor?: string; secondaryColor?: string; textColor?: string }
) {
  const tpl = getTemplateById(templateId);
  return {
    background: overrides?.backgroundColor || tpl.colors.background,
    surface: tpl.colors.surface,
    surfaceAlt: tpl.colors.surfaceAlt,
    textPrimary: overrides?.textColor || tpl.colors.textPrimary,
    textSecondary: tpl.colors.textSecondary,
    primary: overrides?.primaryColor || customization?.primaryColor || tpl.colors.primary,
    secondary: overrides?.secondaryColor || customization?.secondaryColor || tpl.colors.secondary,
    border: tpl.colors.border,
    chartPalette: [
      overrides?.primaryColor || customization?.primaryColor || tpl.colors.primary,
      overrides?.secondaryColor || customization?.secondaryColor || tpl.colors.secondary,
      ...tpl.colors.chartPalette.slice(2),
    ],
    isDark: tpl.isDark,
  };
}
