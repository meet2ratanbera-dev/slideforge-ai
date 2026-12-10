"use client";

import * as React from "react";
import type { DiagramSpec } from "@/types/presentation";
import { renderDiagramToSvg } from "@/lib/visuals/diagram-engine";

interface DiagramRendererProps {
  spec: DiagramSpec;
  primaryColor?: string;
  secondaryColor?: string;
  surfaceColor?: string;
  textColor?: string;
  mutedColor?: string;
  borderColor?: string;
  isDark?: boolean;
  className?: string;
}

/**
 * Unified diagram renderer supporting Mermaid.js, Excalidraw (via RoughJS sketchy SVG),
 * D2, and Custom SVG with deterministic vector fallback for instant zero-flicker rendering.
 */
export function DiagramRenderer({
  spec,
  primaryColor = "#496BFF",
  secondaryColor = "#56A69B",
  surfaceColor = "#FFFFFF",
  textColor = "#17191D",
  mutedColor = "#64748B",
  borderColor = "#CBD5E1",
  isDark = false,
  className = "",
}: DiagramRendererProps) {
  const [liveSvg, setLiveSvg] = React.useState<string | null>(null);
  const roughHostRef = React.useRef<SVGSVGElement>(null);

  // Always compute crisp theme-matched vector SVG immediately so SSR/export never flashes empty
  const fallbackSvg = React.useMemo(() => {
    if (spec.nodes && spec.nodes.length >= 2) {
      return renderDiagramToSvg({
        diagramType: spec.diagramType,
        engine: spec.engine,
        title: spec.title,
        nodes: spec.nodes,
        edges: spec.edges || [],
        direction: spec.direction,
        colors: {
          primary: spec.themeColors?.primary || primaryColor,
          secondary: spec.themeColors?.secondary || secondaryColor,
          surface: surfaceColor,
          text: textColor,
          muted: mutedColor,
          border: borderColor,
        },
      });
    }
    return spec.svg || "";
  }, [
    spec,
    primaryColor,
    secondaryColor,
    surfaceColor,
    textColor,
    mutedColor,
    borderColor,
  ]);

  // Progressive enhancement: render real Mermaid SVG when engine === "mermaid"
  React.useEffect(() => {
    let cancelled = false;
    setLiveSvg(null);

    if (spec.engine !== "mermaid" || !spec.source) return;

    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? "dark" : "base",
          securityLevel: "loose",
          themeVariables: {
            primaryColor: surfaceColor,
            primaryBorderColor: primaryColor,
            primaryTextColor: textColor,
            lineColor: primaryColor,
            secondaryColor: secondaryColor,
            tertiaryColor: surfaceColor,
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: "13px",
          },
        });
        const renderId = `mmd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const { svg } = await mermaid.render(renderId, spec.source);
        if (!cancelled && svg && svg.includes("<svg")) {
          setLiveSvg(svg);
        }
      } catch {
        // Fallback SVG remains active cleanly
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [spec.engine, spec.source, primaryColor, secondaryColor, surfaceColor, textColor, isDark]);

  // Progressive enhancement: render Excalidraw JSON with RoughJS hand-drawn strokes
  React.useEffect(() => {
    if (spec.engine !== "excalidraw" || !spec.source || !roughHostRef.current) return;
    const svgEl = roughHostRef.current;
    while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);

    let cancelled = false;
    (async () => {
      try {
        const parsed = JSON.parse(spec.source) as {
          elements?: {
            type: string;
            x: number;
            y: number;
            width: number;
            height: number;
            strokeColor?: string;
            backgroundColor?: string;
            text?: string;
            points?: [number, number][];
          }[];
        };
        if (!parsed?.elements?.length || cancelled) return;

        const rough = (await import("roughjs")).default;
        const rc = rough.svg(svgEl);

        for (const el of parsed.elements) {
          if (cancelled) return;
          if (el.type === "rectangle") {
            svgEl.appendChild(
              rc.rectangle(el.x, el.y, el.width, el.height, {
                stroke: el.strokeColor || primaryColor,
                fill: el.backgroundColor || surfaceColor,
                fillStyle: "solid",
                strokeWidth: 2,
                roughness: 1.1,
              })
            );
          } else if (el.type === "ellipse") {
            svgEl.appendChild(
              rc.ellipse(el.x + el.width / 2, el.y + el.height / 2, el.width, el.height, {
                stroke: el.strokeColor || secondaryColor,
                fill: el.backgroundColor || surfaceColor,
                fillStyle: "solid",
                strokeWidth: 2,
                roughness: 1.1,
              })
            );
          } else if (el.type === "diamond") {
            const cx = el.x + el.width / 2;
            const cy = el.y + el.height / 2;
            svgEl.appendChild(
              rc.polygon(
                [
                  [cx, el.y],
                  [el.x + el.width, cy],
                  [cx, el.y + el.height],
                  [el.x, cy],
                ],
                {
                  stroke: el.strokeColor || primaryColor,
                  fill: el.backgroundColor || surfaceColor,
                  fillStyle: "solid",
                  strokeWidth: 2,
                  roughness: 1.1,
                }
              )
            );
          } else if (el.type === "arrow" && el.points && el.points.length >= 2) {
            const [p0, p1] = el.points;
            svgEl.appendChild(
              rc.line(el.x + p0[0], el.y + p0[1], el.x + p1[0], el.y + p1[1], {
                stroke: el.strokeColor || primaryColor,
                strokeWidth: 2,
                roughness: 0.9,
              })
            );
          } else if (el.type === "text" && el.text) {
            const textNode = document.createElementNS("http://www.w3.org/2000/svg", "text");
            textNode.setAttribute("x", String(el.x + el.width / 2));
            textNode.setAttribute("y", String(el.y + el.height / 2 + 4));
            textNode.setAttribute("text-anchor", "middle");
            textNode.setAttribute("font-family", "Inter, system-ui, sans-serif");
            textNode.setAttribute("font-size", "12");
            textNode.setAttribute("font-weight", "600");
            textNode.setAttribute("fill", textColor);
            textNode.textContent = el.text.split("\n")[0];
            svgEl.appendChild(textNode);
          }
        }
      } catch {
        // Fallback SVG displays if parsing fails
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [spec.engine, spec.source, primaryColor, secondaryColor, surfaceColor, textColor]);

  if (spec.engine === "excalidraw") {
    return (
      <div className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}>
        <svg
          ref={roughHostRef}
          viewBox="0 0 840 400"
          className="h-full w-full max-h-full max-w-full"
        />
        {!spec.source && (
          <div
            className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: fallbackSvg }}
          />
        )}
      </div>
    );
  }

  const svgToRender = liveSvg || fallbackSvg;

  return (
    <div
      className={`flex h-full w-full items-center justify-center overflow-hidden [&>svg]:h-full [&>svg]:w-full [&>svg]:max-h-full [&>svg]:max-w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: svgToRender }}
    />
  );
}
