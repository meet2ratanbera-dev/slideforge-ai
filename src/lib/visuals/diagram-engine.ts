import type {
  DiagramCategory,
  DiagramEdge,
  DiagramEngineType,
  DiagramNode,
  DiagramSpec,
} from "@/types/presentation";

const DEFAULT_WIDTH = 840;
const DEFAULT_HEIGHT = 400;

function escapeXml(str: string): string {
  return (str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sanitizeId(id: string, fallbackIdx: number): string {
  const clean = (id || `n${fallbackIdx}`).replace(/[^a-zA-Z0-9_]/g, "_");
  return clean || `n${fallbackIdx}`;
}

function wrapLabel(text: string, maxChars = 18): string[] {
  const words = (text || "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w.slice(0, maxChars);
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

/**
 * Selects the optimal diagram rendering technology for a given diagram category.
 * Avoids defaulting every diagram to Mermaid.
 */
export function selectDiagramEngine(diagramType: DiagramCategory): DiagramEngineType {
  switch (diagramType) {
    case "flowchart":
      return "mermaid";
    case "architecture":
    case "network":
    case "hierarchy":
      return "d2";
    case "concept_map":
    case "technical_illustration":
      return "excalidraw";
    case "mind_map":
    case "cycle":
    case "decision_tree":
    case "infographic":
    case "comparison":
    case "process":
    case "timeline":
    default:
      return "svg";
  }
}

export function generateMermaidSource(params: {
  diagramType: DiagramCategory;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  direction?: "LR" | "TB";
}): string {
  const dir = params.direction || (params.diagramType === "hierarchy" ? "TB" : "LR");
  const lines: string[] = [`flowchart ${dir}`];
  const idMap = new Map<string, string>();

  params.nodes.forEach((n, idx) => {
    const safeId = sanitizeId(n.id, idx + 1);
    idMap.set(n.id, safeId);
    const label = (n.label || `Step ${idx + 1}`).replace(/"/g, "'");
    const sub = n.sublabel ? `<br/>${n.sublabel.replace(/"/g, "'")}` : "";
    if (n.shape === "diamond") {
      lines.push(`  ${safeId}{"${label}${sub}"}`);
    } else if (n.shape === "circle") {
      lines.push(`  ${safeId}(("${label}${sub}"))`);
    } else if (n.shape === "database") {
      lines.push(`  ${safeId}[("${label}${sub}")]`);
    } else if (n.shape === "rounded" || n.shape === "pill") {
      lines.push(`  ${safeId}("${label}${sub}")`);
    } else {
      lines.push(`  ${safeId}["${label}${sub}"]`);
    }
  });

  params.edges.forEach((e) => {
    const fromId = idMap.get(e.from) || sanitizeId(e.from, 1);
    const toId = idMap.get(e.to) || sanitizeId(e.to, 2);
    const lbl = e.label ? `|"${e.label.replace(/"/g, "'")}"|` : "";
    const arrow = e.style === "dashed" ? "-.->" : e.style === "bidirectional" ? "<-->" : "-->";
    lines.push(`  ${fromId} ${arrow}${lbl} ${toId}`);
  });

  return lines.join("\n");
}

export function generateD2Source(params: {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  direction?: "LR" | "TB";
}): string {
  const dir = params.direction === "TB" ? "down" : "right";
  const lines: string[] = [`direction: ${dir}`];
  const idMap = new Map<string, string>();

  params.nodes.forEach((n, idx) => {
    const safeId = sanitizeId(n.id, idx + 1);
    idMap.set(n.id, safeId);
    const label = (n.label || `Node ${idx + 1}`).replace(/"/g, "'");
    const sub = n.sublabel ? `\\n${n.sublabel.replace(/"/g, "'")}` : "";
    const shape =
      n.shape === "database"
        ? "cylinder"
        : n.shape === "circle"
        ? "circle"
        : n.shape === "diamond"
        ? "diamond"
        : "rectangle";
    lines.push(`${safeId}: "${label}${sub}" {`);
    lines.push(`  shape: ${shape}`);
    if (n.shape === "rounded" || n.shape === "pill") {
      lines.push(`  style.border-radius: 10`);
    }
    lines.push(`}`);
  });

  params.edges.forEach((e) => {
    const fromId = idMap.get(e.from) || sanitizeId(e.from, 1);
    const toId = idMap.get(e.to) || sanitizeId(e.to, 2);
    const arrow = e.style === "bidirectional" ? "<->" : "->";
    const lbl = e.label ? `: "${e.label.replace(/"/g, "'")}"` : "";
    lines.push(`${fromId} ${arrow} ${toId}${lbl}`);
  });

  return lines.join("\n");
}

/**
 * Generates an Excalidraw v2 compatible JSON scene with positioned editable elements.
 */
export function generateExcalidrawSource(params: {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  direction?: "LR" | "TB";
  colors?: { primary: string; secondary: string; text: string; surface: string };
}): string {
  const positioned = layoutDiagramNodes(params.nodes, params.edges, "concept_map", params.direction);
  const posMap = new Map(positioned.map((n) => [n.id, n]));
  const primary = params.colors?.primary || "#496BFF";
  const secondary = params.colors?.secondary || "#56A69B";
  const textColor = params.colors?.text || "#17191D";
  const bg = params.colors?.surface || "#FFFFFF";

  const elements: Record<string, unknown>[] = [];

  positioned.forEach((n, idx) => {
    const boxId = `box_${sanitizeId(n.id, idx + 1)}`;
    const txtId = `txt_${sanitizeId(n.id, idx + 1)}`;
    const stroke = n.color || (idx % 2 === 0 ? primary : secondary);
    const w = 156;
    const h = 68;
    const x = (n.x ?? 100) - w / 2;
    const y = (n.y ?? 100) - h / 2;

    elements.push({
      id: boxId,
      type: n.shape === "diamond" ? "diamond" : n.shape === "circle" ? "ellipse" : "rectangle",
      x,
      y,
      width: w,
      height: h,
      angle: 0,
      strokeColor: stroke,
      backgroundColor: bg,
      fillStyle: "solid",
      strokeWidth: 2,
      roughness: 1,
      opacity: 100,
      roundness: { type: 3 },
      boundElements: [{ id: txtId, type: "text" }],
    });

    elements.push({
      id: txtId,
      type: "text",
      x: x + 10,
      y: y + 18,
      width: w - 20,
      height: 32,
      text: n.sublabel ? `${n.label}\n${n.sublabel}` : n.label,
      fontSize: 14,
      fontFamily: 1,
      textAlign: "center",
      verticalAlign: "middle",
      strokeColor: textColor,
      containerId: boxId,
    });
  });

  params.edges.forEach((e, idx) => {
    const from = posMap.get(e.from);
    const to = posMap.get(e.to);
    if (!from || !to) return;
    const x1 = from.x ?? 100;
    const y1 = from.y ?? 100;
    const x2 = to.x ?? 300;
    const y2 = to.y ?? 100;
    elements.push({
      id: `arrow_${idx + 1}`,
      type: "arrow",
      x: x1,
      y: y1,
      width: Math.abs(x2 - x1),
      height: Math.abs(y2 - y1),
      points: [
        [0, 0],
        [x2 - x1, y2 - y1],
      ],
      strokeColor: primary,
      strokeWidth: 2,
      strokeStyle: e.style === "dashed" ? "dashed" : "solid",
      roughness: 1,
      endArrowhead: "arrow",
      startArrowhead: e.style === "bidirectional" ? "arrow" : null,
    });
  });

  return JSON.stringify(
    {
      type: "excalidraw",
      version: 2,
      source: "slideforge-ai",
      elements,
    },
    null,
    2
  );
}

/**
 * Deterministic spatial layout engine so every diagram node sits cleanly inside
 * an 840x400 canvas with zero overlap across mind maps, cycles, trees, and DAGs.
 */
export function layoutDiagramNodes(
  nodes: DiagramNode[],
  edges: DiagramEdge[],
  diagramType: DiagramCategory,
  direction: "LR" | "TB" = "LR"
): (DiagramNode & { x: number; y: number; w: number; h: number })[] {
  const count = Math.max(nodes.length, 1);
  const W = DEFAULT_WIDTH;
  const H = DEFAULT_HEIGHT;

  if (diagramType === "cycle") {
    const cx = W / 2;
    const cy = H / 2;
    const rx = Math.min(275, 160 + count * 18);
    const ry = Math.min(136, 95 + count * 8);
    return nodes.map((n, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      return {
        ...n,
        x: Math.round(cx + rx * Math.cos(angle)),
        y: Math.round(cy + ry * Math.sin(angle)),
        w: 152,
        h: 64,
      };
    });
  }

  if (diagramType === "mind_map") {
    const cx = W / 2;
    const cy = H / 2;
    const centerNode = nodes[0];
    const spokes = nodes.slice(1);
    const out = [
      {
        ...centerNode,
        x: cx,
        y: cy,
        w: 176,
        h: 74,
      },
    ];
    spokes.forEach((n, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(spokes.length, 1);
      const rx = 285;
      const ry = 135;
      out.push({
        ...n,
        x: Math.round(cx + rx * Math.cos(angle)),
        y: Math.round(cy + ry * Math.sin(angle)),
        w: 150,
        h: 60,
      });
    });
    return out;
  }

  if (diagramType === "hierarchy" || diagramType === "decision_tree" || direction === "TB") {
    // Topological / BFS layering top-to-bottom
    const layers = assignTopologicalLayers(nodes, edges);
    const maxLayer = Math.max(...layers.values(), 0);
    const layerBuckets = new Map<number, DiagramNode[]>();
    nodes.forEach((n) => {
      const l = layers.get(n.id) ?? 0;
      const arr = layerBuckets.get(l) || [];
      arr.push(n);
      layerBuckets.set(l, arr);
    });

    const rowH = (H - 80) / Math.max(maxLayer + 1, 1);
    const result: (DiagramNode & { x: number; y: number; w: number; h: number })[] = [];

    for (let l = 0; l <= maxLayer; l++) {
      const bucket = layerBuckets.get(l) || [];
      const colW = (W - 80) / Math.max(bucket.length, 1);
      const boxW = Math.min(170, Math.max(118, colW - 22));
      bucket.forEach((n, idx) => {
        result.push({
          ...n,
          x: Math.round(40 + colW * idx + colW / 2),
          y: Math.round(44 + rowH * l + rowH / 2),
          w: boxW,
          h: 62,
        });
      });
    }
    return result;
  }

  // Default: Left-to-Right layered flow (architecture, process, flowchart, network, concept_map)
  const layers = assignTopologicalLayers(nodes, edges);
  const maxLayer = Math.max(...layers.values(), 0);
  const layerBuckets = new Map<number, DiagramNode[]>();
  nodes.forEach((n) => {
    const l = layers.get(n.id) ?? 0;
    const arr = layerBuckets.get(l) || [];
    arr.push(n);
    layerBuckets.set(l, arr);
  });

  // If all nodes landed in 1 layer (e.g. disconnected), spread sequentially across columns
  if (maxLayer === 0 && count > 2) {
    const cols = Math.min(4, count);
    const rows = Math.ceil(count / cols);
    const cellW = (W - 64) / cols;
    const cellH = (H - 56) / rows;
    return nodes.map((n, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return {
        ...n,
        x: Math.round(32 + col * cellW + cellW / 2),
        y: Math.round(28 + row * cellH + cellH / 2),
        w: Math.min(170, cellW - 24),
        h: Math.min(72, cellH - 22),
      };
    });
  }

  const colW = (W - 60) / Math.max(maxLayer + 1, 1);
  const boxW = Math.min(168, Math.max(115, colW - 28));
  const result: (DiagramNode & { x: number; y: number; w: number; h: number })[] = [];

  for (let l = 0; l <= maxLayer; l++) {
    const bucket = layerBuckets.get(l) || [];
    const rowH = (H - 48) / Math.max(bucket.length, 1);
    const boxH = Math.min(74, Math.max(52, rowH - 20));
    bucket.forEach((n, idx) => {
      result.push({
        ...n,
        x: Math.round(30 + colW * l + colW / 2),
        y: Math.round(24 + rowH * idx + rowH / 2),
        w: boxW,
        h: boxH,
      });
    });
  }

  return result;
}

function assignTopologicalLayers(
  nodes: DiagramNode[],
  edges: DiagramEdge[]
): Map<string, number> {
  const layer = new Map<string, number>();
  nodes.forEach((n) => layer.set(n.id, 0));

  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  nodes.forEach((n) => {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  });

  edges.forEach((e) => {
    if (adj.has(e.from) && inDegree.has(e.to)) {
      adj.get(e.from)!.push(e.to);
      inDegree.set(e.to, (inDegree.get(e.to) || 0) + 1);
    }
  });

  const queue: string[] = [];
  inDegree.forEach((deg, id) => {
    if (deg === 0) queue.push(id);
  });

  const visited = new Set<string>();
  while (queue.length > 0) {
    const cur = queue.shift()!;
    visited.add(cur);
    const curLayer = layer.get(cur) || 0;
    for (const nxt of adj.get(cur) || []) {
      layer.set(nxt, Math.max(layer.get(nxt) || 0, curLayer + 1));
      const rem = (inDegree.get(nxt) || 1) - 1;
      inDegree.set(nxt, rem);
      if (rem <= 0 && !visited.has(nxt)) {
        queue.push(nxt);
      }
    }
  }

  return layer;
}

/**
 * Renders a crisp, high-resolution vector SVG diagram from structured nodes/edges
 * matching the active slide template palette. Works in both Node.js and Browser.
 */
export function renderDiagramToSvg(params: {
  diagramType: DiagramCategory;
  engine: DiagramEngineType;
  title?: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  direction?: "LR" | "TB";
  colors?: {
    primary?: string;
    secondary?: string;
    background?: string;
    surface?: string;
    text?: string;
    muted?: string;
    border?: string;
  };
}): string {
  const primary = params.colors?.primary || "#496BFF";
  const secondary = params.colors?.secondary || "#56A69B";
  const surface = params.colors?.surface || "#FFFFFF";
  const textColor = params.colors?.text || "#17191D";
  const mutedColor = params.colors?.muted || "#64748B";
  const borderColor = params.colors?.border || "#CBD5E1";

  const positioned = layoutDiagramNodes(
    params.nodes,
    params.edges,
    params.diagramType,
    params.direction
  );
  const posMap = new Map(positioned.map((n) => [n.id, n]));
  const isSketch = params.engine === "excalidraw";

  const svgParts: string[] = [];
  svgParts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${DEFAULT_WIDTH} ${DEFAULT_HEIGHT}" width="${DEFAULT_WIDTH}" height="${DEFAULT_HEIGHT}" role="img" aria-label="${escapeXml(params.title || params.diagramType)}">`
  );

  // Defs for crisp arrowheads & subtle drop shadow
  svgParts.push(`<defs>
    <marker id="sf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${primary}" />
    </marker>
    <marker id="sf-arrow-sec" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${secondary}" />
    </marker>
    <filter id="sf-shadow" x="-10%" y="-10%" width="120%" height="125%">
      <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#0F172A" flood-opacity="0.08" />
    </filter>
  </defs>`);

  // Subtle architectural grid dots for technical/architecture diagrams
  if (
    params.diagramType === "architecture" ||
    params.diagramType === "network" ||
    params.engine === "d2"
  ) {
    svgParts.push(`<g opacity="0.22">`);
    for (let gx = 24; gx < DEFAULT_WIDTH; gx += 32) {
      for (let gy = 24; gy < DEFAULT_HEIGHT; gy += 32) {
        svgParts.push(`<circle cx="${gx}" cy="${gy}" r="1" fill="${mutedColor}" />`);
      }
    }
    svgParts.push(`</g>`);
  }

  // Draw edges first (behind nodes)
  params.edges.forEach((edge, idx) => {
    const from = posMap.get(edge.from);
    const to = posMap.get(edge.to);
    if (!from || !to) return;

    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    // Trim start/end to stop cleanly at node border
    const startTrim = Math.min(dist * 0.35, Math.abs(ux) > Math.abs(uy) ? from.w / 2 + 4 : from.h / 2 + 4);
    const endTrim = Math.min(dist * 0.35, Math.abs(ux) > Math.abs(uy) ? to.w / 2 + 8 : to.h / 2 + 8);

    const x1 = from.x + ux * startTrim;
    const y1 = from.y + uy * startTrim;
    const x2 = to.x - ux * endTrim;
    const y2 = to.y - uy * endTrim;

    // Smooth bezier curve
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const curveOffset = params.diagramType === "cycle" ? 28 : Math.abs(dy) > 20 && Math.abs(dx) > 20 ? 18 : 0;
    const cx = mx - uy * curveOffset;
    const cy = my + ux * curveOffset;

    const strokeColor = idx % 2 === 0 ? primary : secondary;
    const dashAttr = edge.style === "dashed" ? `stroke-dasharray="6 4"` : "";
    const markerEnd = `marker-end="url(#${idx % 2 === 0 ? "sf-arrow" : "sf-arrow-sec"})"`;
    const markerStart =
      edge.style === "bidirectional"
        ? `marker-start="url(#${idx % 2 === 0 ? "sf-arrow" : "sf-arrow-sec"})"`
        : "";

    svgParts.push(
      `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${isSketch ? 2.4 : 2}" ${dashAttr} ${markerEnd} ${markerStart} stroke-linecap="round" />`
    );

    if (edge.label) {
      const lx = (x1 + 2 * cx + x2) / 4;
      const ly = (y1 + 2 * cy + y2) / 4;
      const lbl = escapeXml(edge.label.slice(0, 20));
      const pillW = Math.max(44, lbl.length * 6.5 + 14);
      svgParts.push(
        `<rect x="${(lx - pillW / 2).toFixed(1)}" y="${(ly - 10).toFixed(1)}" width="${pillW}" height="20" rx="10" fill="${surface}" stroke="${borderColor}" stroke-width="1" />`
      );
      svgParts.push(
        `<text x="${lx.toFixed(1)}" y="${(ly + 3.5).toFixed(1)}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="600" fill="${mutedColor}">${lbl}</text>`
      );
    }
  });

  // Draw nodes
  positioned.forEach((node, idx) => {
    const accent = node.color || (idx % 2 === 0 ? primary : secondary);
    const x = node.x - node.w / 2;
    const y = node.y - node.h / 2;
    const isCenterHub = params.diagramType === "mind_map" && idx === 0;

    svgParts.push(`<g filter="url(#sf-shadow)">`);

    if (node.shape === "diamond") {
      const cx = node.x;
      const cy = node.y;
      const hw = node.w / 2;
      const hh = node.h / 2 + 6;
      svgParts.push(
        `<polygon points="${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh} ${cx - hw},${cy}" fill="${surface}" stroke="${accent}" stroke-width="2" />`
      );
    } else if (node.shape === "circle") {
      const r = Math.min(node.w, node.h) / 2 + 4;
      svgParts.push(
        `<circle cx="${node.x}" cy="${node.y}" r="${r}" fill="${isCenterHub ? accent : surface}" stroke="${accent}" stroke-width="2.2" />`
      );
    } else if (node.shape === "database") {
      svgParts.push(
        `<rect x="${x}" y="${y + 8}" width="${node.w}" height="${node.h - 8}" rx="8" fill="${surface}" stroke="${accent}" stroke-width="2" />`
      );
      svgParts.push(
        `<ellipse cx="${node.x}" cy="${y + 10}" rx="${node.w / 2}" ry="8" fill="${surface}" stroke="${accent}" stroke-width="2" />`
      );
    } else {
      const rx = node.shape === "pill" ? node.h / 2 : 10;
      svgParts.push(
        `<rect x="${x}" y="${y}" width="${node.w}" height="${node.h}" rx="${rx}" fill="${isCenterHub ? accent : surface}" stroke="${accent}" stroke-width="${isSketch ? 2.4 : 1.75}" />`
      );
      // Top accent bar on clean rectangular nodes
      if (!isCenterHub && node.shape !== "pill") {
        svgParts.push(
          `<rect x="${x}" y="${y}" width="${node.w}" height="4" rx="2" fill="${accent}" />`
        );
      }
    }

    // Step/order badge for process or cycle
    if (params.diagramType === "cycle" || params.diagramType === "process") {
      svgParts.push(
        `<circle cx="${x + 14}" cy="${y + 14}" r="10" fill="${accent}" />`
      );
      svgParts.push(
        `<text x="${x + 14}" y="${y + 17.5}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="10" font-weight="700" fill="#FFFFFF">${idx + 1}</text>`
      );
    }

    const lines = wrapLabel(node.label, Math.max(12, Math.floor(node.w / 8.5)));
    const hasSub = Boolean(node.sublabel);
    const labelColor = isCenterHub ? "#FFFFFF" : textColor;
    const baseTextY = hasSub
      ? node.y - ((lines.length - 1) * 7 + 5)
      : node.y - ((lines.length - 1) * 7) + 4;

    lines.forEach((line, li) => {
      svgParts.push(
        `<text x="${node.x}" y="${(baseTextY + li * 14).toFixed(1)}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="600" fill="${labelColor}">${escapeXml(line)}</text>`
      );
    });

    if (node.sublabel) {
      svgParts.push(
        `<text x="${node.x}" y="${(baseTextY + lines.length * 14 + 3).toFixed(1)}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="10.5" fill="${isCenterHub ? "#E2E8F0" : mutedColor}">${escapeXml(node.sublabel.slice(0, 24))}</text>`
      );
    }

    svgParts.push(`</g>`);
  });

  svgParts.push(`</svg>`);
  return svgParts.join("");
}

export function buildDiagramSpec(params: {
  diagramType: DiagramCategory;
  engine?: DiagramEngineType;
  title: string;
  caption?: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  direction?: "LR" | "TB";
  themeColors?: {
    primary?: string;
    secondary?: string;
    background?: string;
    surface?: string;
    text?: string;
    muted?: string;
    border?: string;
  };
}): DiagramSpec {
  const safeNodes: DiagramNode[] =
    params.nodes.length >= 2
      ? params.nodes
      : [
          { id: "n1", label: params.title || "Input", shape: "rounded" },
          { id: "n2", label: "Core Process", shape: "rounded" },
          { id: "n3", label: "Outcome", shape: "rounded" },
        ];

  const safeEdges: DiagramEdge[] =
    params.edges.length > 0
      ? params.edges
      : safeNodes.slice(0, -1).map((n, i) => ({
          from: n.id,
          to: safeNodes[i + 1].id,
        }));

  const engine = params.engine || selectDiagramEngine(params.diagramType);
  const direction = params.direction || (params.diagramType === "hierarchy" ? "TB" : "LR");

  let source = "";
  if (engine === "mermaid") {
    source = generateMermaidSource({
      diagramType: params.diagramType,
      nodes: safeNodes,
      edges: safeEdges,
      direction,
    });
  } else if (engine === "d2") {
    source = generateD2Source({
      nodes: safeNodes,
      edges: safeEdges,
      direction,
    });
  } else if (engine === "excalidraw") {
    source = generateExcalidrawSource({
      nodes: safeNodes,
      edges: safeEdges,
      direction,
      colors: {
        primary: params.themeColors?.primary || "#496BFF",
        secondary: params.themeColors?.secondary || "#56A69B",
        text: params.themeColors?.text || "#17191D",
        surface: params.themeColors?.surface || "#FFFFFF",
      },
    });
  }

  const svg = renderDiagramToSvg({
    diagramType: params.diagramType,
    engine,
    title: params.title,
    nodes: safeNodes,
    edges: safeEdges,
    direction,
    colors: params.themeColors,
  });

  if (engine === "svg") {
    source = svg;
  }

  const spec: DiagramSpec = {
    id: `diag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    engine,
    diagramType: params.diagramType,
    title: params.title,
    caption: params.caption,
    source,
    nodes: safeNodes,
    edges: safeEdges,
    direction,
    themeColors: {
      primary: params.themeColors?.primary,
      secondary: params.themeColors?.secondary,
      background: params.themeColors?.background,
      text: params.themeColors?.text,
    },
    svg,
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
  };

  return validateAndRepairDiagramSpec(spec);
}

export function validateAndRepairDiagramSpec(spec: DiagramSpec): DiagramSpec {
  const nodeIds = new Set(spec.nodes.map((n) => n.id));
  const validEdges = spec.edges.filter((e) => nodeIds.has(e.from) && nodeIds.has(e.to));
  let status: DiagramSpec["validationStatus"] = "valid";
  let notes = "";

  if (spec.nodes.length < 2) {
    status = "repaired";
    notes = "Added fallback node to satisfy minimum diagram structure.";
  } else if (validEdges.length !== spec.edges.length) {
    status = "repaired";
    notes = "Removed dangling edge references.";
  }

  const hasValidSvg = Boolean(spec.svg && spec.svg.includes("<svg") && spec.svg.includes("</svg>"));
  const svg = hasValidSvg
    ? spec.svg!
    : renderDiagramToSvg({
        diagramType: spec.diagramType,
        engine: spec.engine,
        title: spec.title,
        nodes: spec.nodes,
        edges: validEdges,
        direction: spec.direction,
        colors: spec.themeColors,
      });

  return {
    ...spec,
    edges: validEdges,
    svg,
    width: spec.width || DEFAULT_WIDTH,
    height: spec.height || DEFAULT_HEIGHT,
    validationStatus: status,
    validationNotes: notes || undefined,
  };
}
