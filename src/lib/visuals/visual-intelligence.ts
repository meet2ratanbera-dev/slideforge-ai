import type {
  DiagramCategory,
  DiagramEdge,
  DiagramEngineType,
  DiagramNode,
  DiagramSpec,
  PresentationConfigInput,
  SlideContent,
} from "@/types/presentation";
import { aiRouter, type RouterContext } from "@/lib/ai/router";
import { DIAGRAM_PLAN_SCHEMA } from "@/lib/ai/schemas";
import {
  buildDiagramSpec,
  selectDiagramEngine,
} from "@/lib/visuals/diagram-engine";
import { resolveSlideColors } from "@/lib/slides/templates";

const DIAGRAM_ELIGIBLE_LAYOUTS = new Set([
  "process_diagram",
  "architecture_diagram",
  "technical_diagram",
  "infographic",
]);

/**
 * Determines whether a slide benefits from a structured Napkin-style diagram
 * and picks the most meaningful diagram category for its content.
 */
export function inferDiagramCategoryForSlide(slide: SlideContent): DiagramCategory | null {
  const combined = `${slide.title} ${slide.subtitle || ""} ${slide.mainContent} ${slide.bulletPoints.join(" ")}`.toLowerCase();

  if (slide.layoutType === "architecture_diagram") return "architecture";
  if (slide.layoutType === "process_diagram") return "process";
  if (slide.layoutType === "technical_diagram") {
    if (/decision|branch|criteria|if|evaluate/.test(combined)) return "decision_tree";
    if (/network|mesh|graph|nodes|distributed/.test(combined)) return "network";
    if (/hierarchy|layer|stack|tier|taxonomy/.test(combined)) return "hierarchy";
    return "concept_map";
  }
  if (slide.layoutType === "infographic") {
    if (/cycle|loop|feedback|iterative|continuous/.test(combined)) return "cycle";
    if (/mind\s*map|pillar|ecosystem|dimensions/.test(combined)) return "mind_map";
    return "infographic";
  }

  // Also upgrade conceptual text slides that describe systems/workflows when no chart/diagram exists
  if (
    (slide.layoutType === "two_column" || slide.layoutType === "text_image") &&
    !slide.chartSpec &&
    !slide.diagramSpec
  ) {
    if (/neural network|architecture|pipeline|infrastructure|system design/.test(combined)) {
      return "architecture";
    }
    if (/lifecycle|workflow|stages|methodology|step/.test(combined)) {
      return "flowchart";
    }
    if (/decision tree|triage|routing/.test(combined)) {
      return "decision_tree";
    }
  }

  return null;
}

function buildDeterministicDiagramFallback(
  slide: SlideContent,
  category: DiagramCategory,
  engine: DiagramEngineType,
  colors: ReturnType<typeof resolveSlideColors>
): DiagramSpec {
  let nodes: DiagramNode[] = [];
  let edges: DiagramEdge[] = [];

  if (slide.processSteps && slide.processSteps.length >= 2) {
    nodes = slide.processSteps.slice(0, 6).map((s, i) => ({
      id: `step_${i + 1}`,
      label: s.title,
      sublabel: s.description.slice(0, 32),
      shape: i === 0 ? "pill" : "rounded",
    }));
    edges = nodes.slice(0, -1).map((n, i) => ({
      from: n.id,
      to: nodes[i + 1].id,
    }));
  } else if (slide.bulletPoints.length >= 2) {
    const items = slide.bulletPoints.slice(0, 5);
    if (category === "mind_map") {
      nodes = [
        { id: "core", label: slide.title.slice(0, 26), shape: "circle" },
        ...items.map((bp, i) => ({
          id: `b_${i + 1}`,
          label: bp.split(/[:.—-]/)[0].trim().slice(0, 24),
          sublabel: bp.slice(0, 30),
          shape: "rounded" as const,
        })),
      ];
      edges = nodes.slice(1).map((n) => ({ from: "core", to: n.id }));
    } else if (category === "cycle") {
      nodes = items.map((bp, i) => ({
        id: `c_${i + 1}`,
        label: bp.split(/[:.—-]/)[0].trim().slice(0, 22),
        sublabel: bp.slice(0, 26),
        shape: "rounded" as const,
      }));
      edges = nodes.map((n, i) => ({
        from: n.id,
        to: nodes[(i + 1) % nodes.length].id,
      }));
    } else {
      nodes = items.map((bp, i) => ({
        id: `n_${i + 1}`,
        label: bp.split(/[:.—-]/)[0].trim().slice(0, 24),
        sublabel: bp.slice(0, 28),
        shape: category === "architecture" && i === items.length - 1 ? "database" : "rounded",
      }));
      edges = nodes.slice(0, -1).map((n, i) => ({
        from: n.id,
        to: nodes[i + 1].id,
      }));
    }
  } else {
    nodes = [
      { id: "input", label: "Input & Context", shape: "pill" },
      { id: "core", label: slide.title.slice(0, 24), shape: "rounded" },
      { id: "output", label: "Verified Outcome", shape: "rounded" },
    ];
    edges = [
      { from: "input", to: "core", label: "feeds" },
      { from: "core", to: "output", label: "produces" },
    ];
  }

  return buildDiagramSpec({
    diagramType: category,
    engine,
    title: slide.title,
    caption: slide.subtitle || slide.centralMessage,
    nodes,
    edges,
    themeColors: {
      primary: colors.primary,
      secondary: colors.secondary,
      background: colors.background,
      surface: colors.surface,
      text: colors.textPrimary,
      muted: colors.textSecondary,
      border: colors.border,
    },
  });
}

/**
 * Generates or upgrades a meaningful visual diagram for a single slide using
 * the Central AI Router (`diagram_planning` task) and deterministic validation.
 */
export async function generateVisualDiagramForSlide(params: {
  slide: SlideContent;
  config: PresentationConfigInput;
  forcedCategory?: DiagramCategory;
  forcedEngine?: DiagramEngineType;
  routerCtx?: RouterContext;
}): Promise<DiagramSpec | undefined> {
  const { slide, config } = params;
  const category = params.forcedCategory || inferDiagramCategoryForSlide(slide);
  if (!category && !DIAGRAM_ELIGIBLE_LAYOUTS.has(slide.layoutType)) {
    return slide.diagramSpec;
  }

  const finalCategory: DiagramCategory = category || "infographic";
  const engine = params.forcedEngine || selectDiagramEngine(finalCategory);
  const colors = resolveSlideColors(config.templateId, config.customization, slide.styleOverrides);

  try {
    const plan = await aiRouter.generateJSON<{
      diagramType: DiagramCategory;
      title: string;
      caption?: string;
      direction: "LR" | "TB";
      nodes: DiagramNode[];
      edges: DiagramEdge[];
    }>(
      "diagram_planning",
      {
        systemInstruction: `You are SlideForge AI's Visual Intelligence Engine (inspired by Napkin AI).
Transform the slide's concepts into a crystal-clear, meaningful ${finalCategory} diagram.
STRICT RULES:
1. Keep 3 to 6 concise nodes (labels 2-5 words, optional sublabel <= 5 words).
2. Connect nodes with meaningful edges (include concise verb edge labels where helpful).
3. Never invent statistics; focus on structural, causal, hierarchical, or sequential relationships.
4. For mind_map, node[0] MUST be the central concept and edges connect node[0] to spokes.
5. For cycle, connect the last node back to node[0].
6. Language: ${config.customization.language}.`,
        prompt: `Slide Title: ${slide.title}
Subtitle: ${slide.subtitle || ""}
Main Explanation: ${slide.mainContent}
Key Points:
${slide.bulletPoints.map((b) => `- ${b}`).join("\n")}
Process Steps: ${JSON.stringify(slide.processSteps || [])}
Target Diagram Category: ${finalCategory}`,
        schema: DIAGRAM_PLAN_SCHEMA,
        thinkingLevel: "low",
      },
      params.routerCtx
    );

    const chosenCategory = params.forcedCategory || plan.data.diagramType || finalCategory;
    const chosenEngine = params.forcedEngine || engine;

    return buildDiagramSpec({
      diagramType: chosenCategory,
      engine: chosenEngine,
      title: plan.data.title || slide.title,
      caption: plan.data.caption || slide.subtitle,
      nodes: plan.data.nodes || [],
      edges: plan.data.edges || [],
      direction: plan.data.direction || (chosenCategory === "hierarchy" ? "TB" : "LR"),
      themeColors: {
        primary: colors.primary,
        secondary: colors.secondary,
        background: colors.background,
        surface: colors.surface,
        text: colors.textPrimary,
        muted: colors.textSecondary,
        border: colors.border,
      },
    });
  } catch {
    return buildDeterministicDiagramFallback(slide, finalCategory, engine, colors);
  }
}
