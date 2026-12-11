/**
 * Centralized Brand Configuration for Slyvora.
 * Update brand name, tagline, metadata, palette tokens, and links in one place.
 */

export const BRAND = {
  name: "Slyvora",
  shortName: "Slyvora",
  wordmark: "SLYVORA",
  tagline: "Ideas, intelligently presented.",
  description:
    "Slyvora is an AI-powered research and presentation creation platform that transforms ideas into research-backed, beautifully designed and professionally structured presentations.",
  domain: "slyvora.app",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "https://slideforge-ai-kohl.vercel.app",
  supportEmail: "hello@slyvora.app",
  copyrightHolder: "Slyvora",
  colors: {
    background: "#F8F8F5",
    surface: "#FFFFFF",
    surfaceMuted: "#F1F1EC",
    textPrimary: "#17191D",
    textSecondary: "#777C85",
    primary: "#536DFE",
    secondary: "#79A99C",
    border: "#E8E9E5",
    darkBackground: "#111318",
    darkSurface: "#1A1D24",
    darkBorder: "#262A34",
  },
  exportSignature: "Slyvora · Ideas, intelligently presented.",
  exportCreator: "Slyvora Unified Export Engine",
  storage: {
    // Keep existing Supabase bucket names unchanged to preserve deployed storage policies
    exportsBucket: "slideforge-exports",
    assetsBucket: "slideforge-assets",
    sessionUploadKey: "slyvora_uploaded_doc",
    legacySessionUploadKey: "slideforge_uploaded_doc",
  },
} as const;

export type BrandConfig = typeof BRAND;
