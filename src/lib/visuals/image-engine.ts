import type { ImageSuggestion } from "@/types/presentation";
import { isUnsplashConfigured } from "@/lib/env";
import { getSystemGovernanceSettings } from "@/lib/ai/registry";

export interface ResolvedVisualAsset {
  imageUrl?: string;
  svgMarkup?: string;
  altText: string;
  caption: string;
  provider: ImageSuggestion["provider"];
  attribution?: string;
  attributionUrl?: string;
  aspectRatio: "16:9" | "4:3" | "1:1";
}

function escapeXml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Generates clean, domain-matched open-source SVG illustrations when photography
 * is unavailable or when a technical presentation benefits from vector visuals.
 */
export function generateTechnicalSvgIllustration(params: {
  query: string;
  title: string;
  primaryColor?: string;
  secondaryColor?: string;
  surfaceColor?: string;
  textColor?: string;
}): string {
  const primary = params.primaryColor || "#496BFF";
  const secondary = params.secondaryColor || "#56A69B";
  const surface = params.surfaceColor || "#FFFFFF";
  const text = params.textColor || "#17191D";
  const q = `${params.query} ${params.title}`.toLowerCase();

  let motif: "neural" | "medical" | "energy" | "growth" | "network" = "network";
  if (/neural|deep learning|transformer|ai|machine learning|llm|model/.test(q)) {
    motif = "neural";
  } else if (/health|medical|clinical|hospital|biology|crispr|radiology/.test(q)) {
    motif = "medical";
  } else if (/climate|energy|solar|battery|carbon|warming|grid|green/.test(q)) {
    motif = "energy";
  } else if (/market|startup|growth|revenue|business|saas|finance|pitch/.test(q)) {
    motif = "growth";
  }

  const label = escapeXml((params.title || params.query).slice(0, 34));

  if (motif === "neural") {
    const layers = [
      { x: 95, ys: [90, 150, 210, 270] },
      { x: 220, ys: [70, 130, 190, 250, 290] },
      { x: 345, ys: [100, 180, 260] },
      { x: 455, ys: [140, 220] },
    ];
    const lines: string[] = [];
    for (let l = 0; l < layers.length - 1; l++) {
      for (const y1 of layers[l].ys) {
        for (const y2 of layers[l + 1].ys) {
          lines.push(
            `<line x1="${layers[l].x}" y1="${y1}" x2="${layers[l + 1].x}" y2="${y2}" stroke="${primary}" stroke-opacity="0.25" stroke-width="1.5" />`
          );
        }
      }
    }
    const nodes = layers
      .map((layer, li) =>
        layer.ys
          .map(
            (y) =>
              `<circle cx="${layer.x}" cy="${y}" r="12" fill="${surface}" stroke="${li % 2 === 0 ? primary : secondary}" stroke-width="2.5" />`
          )
          .join("")
      )
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 360" width="540" height="360">
      <rect width="540" height="360" rx="16" fill="${surface}" />
      ${lines.join("")}
      ${nodes}
      <text x="270" y="335" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="${text}">${label}</text>
    </svg>`;
  }

  if (motif === "medical") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 360" width="540" height="360">
      <rect width="540" height="360" rx="16" fill="${surface}" />
      <circle cx="270" cy="165" r="105" fill="${primary}" fill-opacity="0.08" stroke="${primary}" stroke-opacity="0.25" stroke-width="2" />
      <circle cx="270" cy="165" r="68" fill="${secondary}" fill-opacity="0.12" stroke="${secondary}" stroke-width="2" />
      <path d="M 110 175 L 185 175 L 210 120 L 238 220 L 265 100 L 292 205 L 315 160 L 340 175 L 430 175" fill="none" stroke="${primary}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
      <rect x="258" y="42" width="24" height="6" rx="3" fill="${secondary}" />
      <rect x="267" y="33" width="6" height="24" rx="3" fill="${secondary}" />
      <text x="270" y="325" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="${text}">${label}</text>
    </svg>`;
  }

  if (motif === "energy") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 360" width="540" height="360">
      <rect width="540" height="360" rx="16" fill="${surface}" />
      <circle cx="270" cy="165" r="95" fill="none" stroke="${secondary}" stroke-width="3" stroke-dasharray="10 6" />
      <circle cx="270" cy="165" r="64" fill="${secondary}" fill-opacity="0.14" stroke="${primary}" stroke-width="2.5" />
      <polygon points="282,115 244,172 272,172 258,218 302,158 272,158" fill="${primary}" />
      <circle cx="135" cy="165" r="22" fill="${surface}" stroke="${secondary}" stroke-width="2" />
      <circle cx="405" cy="165" r="22" fill="${surface}" stroke="${primary}" stroke-width="2" />
      <line x1="157" y1="165" x2="206" y2="165" stroke="${secondary}" stroke-width="2" />
      <line x1="334" y1="165" x2="383" y2="165" stroke="${primary}" stroke-width="2" />
      <text x="270" y="325" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="${text}">${label}</text>
    </svg>`;
  }

  if (motif === "growth") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 360" width="540" height="360">
      <rect width="540" height="360" rx="16" fill="${surface}" />
      <line x1="80" y1="265" x2="460" y2="265" stroke="${text}" stroke-opacity="0.2" stroke-width="2" />
      <rect x="110" y="205" width="54" height="60" rx="6" fill="${secondary}" fill-opacity="0.35" />
      <rect x="190" y="165" width="54" height="100" rx="6" fill="${secondary}" fill-opacity="0.6" />
      <rect x="270" y="120" width="54" height="145" rx="6" fill="${primary}" fill-opacity="0.7" />
      <rect x="350" y="75" width="54" height="190" rx="6" fill="${primary}" />
      <path d="M 110 190 Q 230 145 385 62" fill="none" stroke="${secondary}" stroke-width="3" stroke-linecap="round" />
      <circle cx="385" cy="62" r="6" fill="${secondary}" />
      <text x="270" y="325" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="${text}">${label}</text>
    </svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 360" width="540" height="360">
    <rect width="540" height="360" rx="16" fill="${surface}" />
    <circle cx="270" cy="165" r="46" fill="${primary}" fill-opacity="0.12" stroke="${primary}" stroke-width="2.5" />
    <circle cx="140" cy="95" r="24" fill="${surface}" stroke="${secondary}" stroke-width="2" />
    <circle cx="400" cy="95" r="24" fill="${surface}" stroke="${secondary}" stroke-width="2" />
    <circle cx="140" cy="235" r="24" fill="${surface}" stroke="${primary}" stroke-width="2" />
    <circle cx="400" cy="235" r="24" fill="${surface}" stroke="${primary}" stroke-width="2" />
    <line x1="162" y1="108" x2="230" y2="144" stroke="${secondary}" stroke-width="2" />
    <line x1="378" y1="108" x2="310" y2="144" stroke="${secondary}" stroke-width="2" />
    <line x1="162" y1="222" x2="230" y2="186" stroke="${primary}" stroke-width="2" />
    <line x1="378" y1="222" x2="310" y2="186" stroke="${primary}" stroke-width="2" />
    <text x="270" y="325" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="${text}">${label}</text>
  </svg>`;
}

async function searchUnsplashPhoto(query: string): Promise<ResolvedVisualAsset | null> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key || !isUnsplashConfigured()) return null;

  try {
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(
      query
    )}&per_page=3&orientation=landscape&content_filter=high`;
    const res = await fetch(url, {
      headers: { Authorization: `Client-ID ${key}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const photo = data?.results?.[0];
    if (!photo?.urls?.regular) return null;

    return {
      imageUrl: photo.urls.regular,
      altText: photo.alt_description || query,
      caption: photo.description || query,
      provider: "unsplash",
      attribution: photo.user?.name ? `Photo by ${photo.user.name} on Unsplash` : "Unsplash",
      attributionUrl: photo.links?.html,
      aspectRatio: "16:9",
    };
  } catch {
    return null;
  }
}

async function searchWikimediaPhoto(query: string): Promise<ResolvedVisualAsset | null> {
  try {
    const cleanQuery = query.split(/\s+/).slice(0, 5).join(" ");
    const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      cleanQuery
    )}&gsrlimit=4&prop=imageinfo&iiprop=url|mime|dimensions&iiurlwidth=1200&format=json&origin=*`;
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {}) as {
      title?: string;
      imageinfo?: {
        url?: string;
        thumburl?: string;
        mime?: string;
        width?: number;
        height?: number;
      }[];
    }[];

    for (const p of pages) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      if (!info.mime || !/^image\/(jpeg|png|webp)$/.test(info.mime)) continue;
      if ((info.width || 0) < 600 || (info.height || 0) < 350) continue;
      return {
        imageUrl: info.thumburl || info.url,
        altText: (p.title || query).replace(/^File:/, "").replace(/\.[^.]+$/, ""),
        caption: query,
        provider: "wikimedia",
        attribution: "Wikimedia Commons (Open License)",
        aspectRatio: "4:3",
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves contextually appropriate visual media for a slide.
 * Technical topics prioritize SVG technical illustrations over decorative stock photos.
 */
export async function resolveSlideVisualAsset(params: {
  query: string;
  title: string;
  caption?: string;
  isTechnical?: boolean;
  primaryColor?: string;
  secondaryColor?: string;
  surfaceColor?: string;
  textColor?: string;
}): Promise<ResolvedVisualAsset> {
  const settings = await getSystemGovernanceSettings();

  if (!params.isTechnical) {
    if (settings.unsplashEnabled) {
      const unsplash = await searchUnsplashPhoto(params.query);
      if (unsplash) {
        return {
          ...unsplash,
          caption: params.caption || unsplash.caption,
        };
      }
    }

    if (settings.wikimediaFallbackEnabled) {
      const wiki = await searchWikimediaPhoto(params.query);
      if (wiki) {
        return {
          ...wiki,
          caption: params.caption || wiki.caption,
        };
      }
    }
  }

  const svgMarkup = generateTechnicalSvgIllustration({
    query: params.query,
    title: params.title,
    primaryColor: params.primaryColor,
    secondaryColor: params.secondaryColor,
    surfaceColor: params.surfaceColor,
    textColor: params.textColor,
  });

  return {
    svgMarkup,
    altText: params.title || params.query,
    caption: params.caption || params.query,
    provider: "svg_illustration",
    aspectRatio: "4:3",
  };
}
