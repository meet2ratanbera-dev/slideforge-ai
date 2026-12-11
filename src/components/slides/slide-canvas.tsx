"use client";

import * as React from "react";
import { Image as ImageIcon, Quote as QuoteIcon } from "lucide-react";
import type {
  PresentationCustomization,
  ResearchSource,
  SlideContent,
} from "@/types/presentation";
import { BRAND } from "@/config/brand";
import { getTemplateById, resolveSlideColors } from "@/lib/slides/templates";
import { SlideChart } from "./slide-chart";
import { DiagramRenderer } from "./diagram-renderer";
import { cn } from "@/lib/utils";

const VIRTUAL_WIDTH = 960;
const VIRTUAL_HEIGHT = 540;

interface SlideCanvasProps {
  slide: SlideContent;
  totalSlides: number;
  templateId: string;
  customization?: Partial<PresentationCustomization>;
  sources?: ResearchSource[];
  editable?: boolean;
  onChangeSlide?: (updated: SlideContent) => void;
  className?: string;
}

export function SlideCanvas({
  slide,
  totalSlides,
  templateId,
  customization,
  sources = [],
  editable = false,
  onChangeSlide,
  className,
}: SlideCanvasProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [scale, setScale] = React.useState(1);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(width / VIRTUAL_WIDTH);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const tpl = getTemplateById(templateId);
  const colors = resolveSlideColors(templateId, customization, slide.styleOverrides);
  const headingFont =
    slide.styleOverrides?.fontFamily ||
    (customization?.fontFamily && customization.fontFamily !== "Inter"
      ? customization.fontFamily
      : tpl.typography.headingFont);
  const bodyFont = tpl.typography.bodyFont;

  const sourceMap = React.useMemo(
    () => new Map(sources.map((s) => [s.sourceKey, s])),
    [sources]
  );

  const patch = (partial: Partial<SlideContent>) => {
    if (!editable || !onChangeSlide) return;
    onChangeSlide({ ...slide, ...partial });
  };

  const renderEditableText = (
    value: string,
    onSave: (next: string) => void,
    style: React.CSSProperties,
    textClassName?: string,
    multiline = false
  ) => {
    if (!editable) {
      return (
        <div style={style} className={textClassName}>
          {value}
        </div>
      );
    }

    if (multiline) {
      return (
        <textarea
          value={value}
          onChange={(e) => onSave(e.target.value)}
          rows={3}
          style={style}
          className={cn(
            "w-full resize-none rounded border border-transparent bg-transparent px-1 -mx-1 outline-none transition-colors hover:border-primary/40 focus:border-primary focus:bg-black/5 dark:focus:bg-white/5",
            textClassName
          )}
        />
      );
    }

    return (
      <input
        type="text"
        value={value}
        onChange={(e) => onSave(e.target.value)}
        style={style}
        className={cn(
          "w-full rounded border border-transparent bg-transparent px-1 -mx-1 outline-none transition-colors hover:border-primary/40 focus:border-primary focus:bg-black/5 dark:focus:bg-white/5",
          textClassName
        )}
      />
    );
  };

  const renderHeader = () => (
    <div className="mb-4">
      <div className="mb-2 flex items-center gap-2.5">
        <div
          className="h-1 w-10 rounded-full"
          style={{ backgroundColor: colors.primary }}
        />
        {slide.sectionLabel && (
          <span
            className="text-[10.5px] font-semibold uppercase tracking-widest"
            style={{ color: colors.secondary }}
          >
            {slide.sectionLabel}
          </span>
        )}
      </div>
      {renderEditableText(
        slide.title,
        (title) => patch({ title }),
        { color: colors.textPrimary, fontFamily: headingFont },
        "text-[25px] font-bold leading-tight tracking-tight"
      )}
      {(slide.subtitle || slide.centralMessage || editable) &&
        renderEditableText(
          slide.subtitle || slide.centralMessage || "",
          (subtitle) => patch({ subtitle }),
          { color: colors.textSecondary, fontFamily: bodyFont },
          "mt-1 text-[13px] leading-snug"
        )}
    </div>
  );

  const renderFooter = () => (
    <div
      className="mt-auto flex items-center justify-between border-t pt-2.5 text-[11px]"
      style={{ borderColor: colors.border, color: colors.textSecondary, fontFamily: bodyFont }}
    >
      <div className="flex items-center gap-2 truncate">
        {slide.sourceKeys.length > 0 ? (
          <>
            <span className="font-medium">Sources:</span>
            {slide.sourceKeys.slice(0, 4).map((k) => {
              const src = sourceMap.get(k);
              return (
                <span
                  key={k}
                  className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: colors.surfaceAlt,
                    color: colors.primary,
                  }}
                >
                  [{k}] {src?.publisher || ""}
                </span>
              );
            })}
          </>
        ) : (
          <span>{BRAND.name}</span>
        )}
      </div>
      <span className="font-mono text-[11px] tabular-nums">
        {slide.slideNumber} / {totalSlides}
      </span>
    </div>
  );

  const renderVisualMediaBox = () => {
    const img = slide.imageSuggestion;
    if (!img) return null;

    return (
      <div className="flex h-full flex-col">
        <div
          className="flex flex-1 flex-col items-center justify-center overflow-hidden rounded-xl border p-3 text-center"
          style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
        >
          {img.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img.imageUrl}
              alt={img.altText || img.caption || slide.title}
              className="h-full w-full rounded-lg object-cover"
            />
          ) : img.svgMarkup ? (
            <div
              className="flex h-full w-full items-center justify-center [&>svg]:h-full [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: img.svgMarkup }}
            />
          ) : (
            <>
              <ImageIcon className="mb-2.5 h-8 w-8 opacity-45" style={{ color: colors.primary }} />
              <p className="text-[12px] font-medium" style={{ color: colors.textPrimary }}>
                Suggested Visual
              </p>
              <p className="mt-1 text-[11px] leading-snug" style={{ color: colors.textSecondary }}>
                {img.query}
              </p>
            </>
          )}
        </div>
        {(img.caption || img.attribution) && (
          <p className="mt-1.5 truncate text-[10.5px] italic" style={{ color: colors.textSecondary }}>
            {img.caption}
            {img.attribution ? ` · ${img.attribution}` : ""}
          </p>
        )}
      </div>
    );
  };

  const renderBody = () => {
    switch (slide.layoutType) {
      case "title":
        return (
          <div className="relative flex h-full flex-col justify-between overflow-hidden p-12">
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-15 blur-2xl"
              style={{ backgroundColor: colors.primary }}
            />
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider"
                style={{ backgroundColor: colors.surfaceAlt, color: colors.primary }}
              >
                Research-Backed Deck
              </span>
              <span className="text-xs font-medium" style={{ color: colors.textSecondary }}>
                {tpl.name}
              </span>
            </div>

            <div className="my-auto max-w-[780px]">
              <div
                className="mb-5 h-1.5 w-16 rounded-full"
                style={{ backgroundColor: colors.primary }}
              />
              {renderEditableText(
                slide.title,
                (title) => patch({ title }),
                { color: colors.textPrimary, fontFamily: headingFont },
                "text-[42px] font-bold leading-[1.12] tracking-tight"
              )}
              {(slide.subtitle || slide.mainContent || editable) &&
                renderEditableText(
                  slide.subtitle || slide.mainContent || "",
                  (subtitle) => patch({ subtitle }),
                  { color: colors.textSecondary, fontFamily: bodyFont },
                  "mt-4 text-[18px] leading-relaxed",
                  true
                )}
            </div>

            <div
              className="flex items-center justify-between border-t pt-4 text-xs"
              style={{ borderColor: colors.border, color: colors.textSecondary }}
            >
              <span>{BRAND.exportSignature}</span>
              <span>{totalSlides} Slides</span>
            </div>
          </div>
        );

      case "minimal_title":
        return (
          <div className="flex h-full flex-col justify-center px-16 py-12">
            <div className="max-w-[740px]">
              <span
                className="font-mono text-xs font-semibold uppercase tracking-widest"
                style={{ color: colors.primary }}
              >
                {tpl.name}
              </span>
              {renderEditableText(
                slide.title,
                (title) => patch({ title }),
                { color: colors.textPrimary, fontFamily: headingFont },
                "mt-3 text-[44px] font-bold leading-[1.1] tracking-tight"
              )}
              <div className="my-6 h-px w-24" style={{ backgroundColor: colors.border }} />
              {(slide.subtitle || slide.mainContent || editable) &&
                renderEditableText(
                  slide.subtitle || slide.mainContent || "",
                  (subtitle) => patch({ subtitle }),
                  { color: colors.textSecondary, fontFamily: bodyFont },
                  "text-[17px] leading-relaxed",
                  true
                )}
            </div>
          </div>
        );

      case "section_divider":
        return (
          <div
            className="flex h-full flex-col justify-between p-14"
            style={{ backgroundColor: colors.surfaceAlt }}
          >
            <span
              className="font-mono text-xs font-semibold uppercase tracking-widest"
              style={{ color: colors.primary }}
            >
              Section {String(slide.slideNumber).padStart(2, "0")}
            </span>
            <div className="my-auto max-w-[760px]">
              <div className="mb-4 h-1.5 w-14 rounded-full" style={{ backgroundColor: colors.secondary }} />
              {renderEditableText(
                slide.title,
                (title) => patch({ title }),
                { color: colors.textPrimary, fontFamily: headingFont },
                "text-[38px] font-bold leading-tight tracking-tight"
              )}
              {(slide.subtitle || slide.mainContent) && (
                <p className="mt-3 text-[17px] leading-relaxed" style={{ color: colors.textSecondary }}>
                  {slide.subtitle || slide.mainContent}
                </p>
              )}
            </div>
            <div className="text-xs font-mono" style={{ color: colors.textSecondary }}>
              {slide.slideNumber} / {totalSlides}
            </div>
          </div>
        );

      case "two_column":
      case "two_column_comparison": {
        const isComparison = slide.layoutType === "two_column_comparison";
        const cols =
          slide.comparisonColumns && slide.comparisonColumns.length >= 2
            ? slide.comparisonColumns.slice(0, 2)
            : [
                {
                  heading: isComparison ? "Key Advantages" : "Core Principles",
                  points: slide.bulletPoints.slice(0, Math.ceil(slide.bulletPoints.length / 2)),
                },
                {
                  heading: isComparison ? "Considerations" : "Operational Impact",
                  points: slide.bulletPoints.slice(Math.ceil(slide.bulletPoints.length / 2)),
                },
              ];
        return (
          <div className="flex flex-1 flex-col gap-3 min-h-0">
            {slide.mainContent && (
              <p className="text-[13px] leading-snug" style={{ color: colors.textSecondary }}>
                {slide.mainContent}
              </p>
            )}
            <div className="grid flex-1 grid-cols-2 gap-5 min-h-0">
              {cols.map((col, cIdx) => (
                <div
                  key={cIdx}
                  className="flex flex-col overflow-hidden rounded-xl border border-t-4 p-5"
                  style={{
                    backgroundColor: colors.surface,
                    borderTopColor: cIdx === 0 ? colors.primary : colors.secondary,
                    borderRightColor: colors.border,
                    borderBottomColor: colors.border,
                    borderLeftColor: colors.border,
                  }}
                >
                  {renderEditableText(
                    col.heading,
                    (heading) => {
                      const nextCols = [...cols];
                      nextCols[cIdx] = { ...col, heading };
                      patch({ comparisonColumns: nextCols });
                    },
                    { color: colors.textPrimary, fontFamily: headingFont },
                    "mb-3 text-[15.5px] font-semibold"
                  )}
                  <ul className="space-y-2 text-[12.5px]" style={{ color: colors.textSecondary }}>
                    {col.points.slice(0, 5).map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2.5">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: cIdx === 0 ? colors.primary : colors.secondary,
                          }}
                        />
                        {renderEditableText(
                          pt,
                          (val) => {
                            const nextCols = [...cols];
                            const nextPts = [...col.points];
                            nextPts[pIdx] = val;
                            nextCols[cIdx] = { ...col, points: nextPts };
                            patch({ comparisonColumns: nextCols });
                          },
                          { color: colors.textSecondary },
                          "text-[12.5px] leading-snug"
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "three_column_cards": {
        const cards =
          slide.cards && slide.cards.length > 0
            ? slide.cards.slice(0, 3)
            : slide.bulletPoints.slice(0, 3).map((bp, i) => ({
                title: bp.split(/[:.—-]/)[0].trim() || `Pillar ${i + 1}`,
                body: bp,
                metric: slide.statistics[i]?.value,
              }));
        return (
          <div className="flex flex-1 flex-col gap-3 min-h-0">
            {slide.mainContent && (
              <p className="text-[13px] leading-snug" style={{ color: colors.textSecondary }}>
                {slide.mainContent}
              </p>
            )}
            <div className="grid flex-1 grid-cols-3 gap-4 min-h-0">
              {cards.map((card, i) => (
                <div
                  key={i}
                  className="flex flex-col rounded-xl border p-5"
                  style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white"
                      style={{ backgroundColor: i % 2 === 0 ? colors.primary : colors.secondary }}
                    >
                      0{i + 1}
                    </span>
                    {card.metric && (
                      <span
                        className="font-mono text-sm font-bold"
                        style={{ color: i % 2 === 0 ? colors.primary : colors.secondary }}
                      >
                        {card.metric}
                      </span>
                    )}
                  </div>
                  <h4
                    className="mb-2 text-[14.5px] font-semibold leading-snug"
                    style={{ color: colors.textPrimary, fontFamily: headingFont }}
                  >
                    {card.title}
                  </h4>
                  <p className="text-[12.5px] leading-relaxed" style={{ color: colors.textSecondary }}>
                    {card.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "architecture_diagram":
      case "technical_diagram": {
        const hasBullets = slide.bulletPoints.length > 0;
        return (
          <div className="grid flex-1 grid-cols-12 gap-4 min-h-0">
            <div
              className={cn(
                "flex flex-col overflow-hidden rounded-xl border p-3",
                hasBullets ? "col-span-8" : "col-span-12"
              )}
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              {slide.diagramSpec ? (
                <DiagramRenderer
                  spec={slide.diagramSpec}
                  primaryColor={colors.primary}
                  secondaryColor={colors.secondary}
                  surfaceColor={colors.surface}
                  textColor={colors.textPrimary}
                  mutedColor={colors.textSecondary}
                  borderColor={colors.border}
                  isDark={colors.isDark}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs" style={{ color: colors.textSecondary }}>
                  Generate a diagram in the Visual Inspector.
                </div>
              )}
            </div>

            {hasBullets && (
              <div
                className="col-span-4 flex flex-col rounded-xl border p-4"
                style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
              >
                <p
                  className="mb-2.5 text-[13px] font-semibold"
                  style={{ color: colors.textPrimary, fontFamily: headingFont }}
                >
                  Architecture Takeaways
                </p>
                {slide.mainContent && (
                  <p className="mb-2.5 text-[11.5px] leading-snug" style={{ color: colors.textSecondary }}>
                    {slide.mainContent}
                  </p>
                )}
                <ul className="space-y-2 text-[12px]" style={{ color: colors.textSecondary }}>
                  {slide.bulletPoints.slice(0, 5).map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: i % 2 === 0 ? colors.primary : colors.secondary }}
                      />
                      <span className="leading-snug">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      }

      case "timeline": {
        const items = (slide.timelineItems || []).slice(0, 5);
        return (
          <div className="flex flex-1 flex-col justify-center min-h-0">
            <div className="relative">
              <div
                className="absolute left-6 right-6 top-[46px] h-0.5"
                style={{ backgroundColor: colors.primary }}
              />
              <div
                className="grid gap-3.5"
                style={{ gridTemplateColumns: `repeat(${Math.max(items.length, 1)}, minmax(0, 1fr))` }}
              >
                {items.map((item, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <span
                      className="mb-2 text-[13px] font-bold"
                      style={{ color: colors.primary, fontFamily: headingFont }}
                    >
                      {item.date}
                    </span>
                    <div
                      className="z-10 mb-4 h-4 w-4 rounded-full border-2"
                      style={{
                        backgroundColor: i % 2 === 0 ? colors.primary : colors.secondary,
                        borderColor: colors.background,
                      }}
                    />
                    <div
                      className="w-full rounded-xl border p-3.5"
                      style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                    >
                      <p
                        className="mb-1.5 text-[13px] font-semibold leading-snug"
                        style={{ color: colors.textPrimary, fontFamily: headingFont }}
                      >
                        {item.title}
                      </p>
                      <p
                        className="text-[11.5px] leading-relaxed"
                        style={{ color: colors.textSecondary }}
                      >
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case "process_diagram": {
        if (slide.diagramSpec) {
          return (
            <div className="flex flex-1 flex-col gap-3 min-h-0">
              <div
                className="flex-1 overflow-hidden rounded-xl border p-3"
                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
              >
                <DiagramRenderer
                  spec={slide.diagramSpec}
                  primaryColor={colors.primary}
                  secondaryColor={colors.secondary}
                  surfaceColor={colors.surface}
                  textColor={colors.textPrimary}
                  mutedColor={colors.textSecondary}
                  borderColor={colors.border}
                  isDark={colors.isDark}
                />
              </div>
            </div>
          );
        }
        const steps = (slide.processSteps || []).slice(0, 5);
        return (
          <div
            className="grid flex-1 items-stretch gap-3.5 min-h-0 py-2"
            style={{ gridTemplateColumns: `repeat(${Math.max(steps.length, 1)}, minmax(0, 1fr))` }}
          >
            {steps.map((step, i) => (
              <div
                key={i}
                className="flex flex-col rounded-xl border p-4"
                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
              >
                <div
                  className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: i % 2 === 0 ? colors.primary : colors.secondary }}
                >
                  {step.stepNumber || i + 1}
                </div>
                <p
                  className="mb-2 text-[14px] font-semibold leading-snug"
                  style={{ color: colors.textPrimary, fontFamily: headingFont }}
                >
                  {step.title}
                </p>
                <p className="text-[12px] leading-relaxed" style={{ color: colors.textSecondary }}>
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        );
      }

      case "statistical_dashboard": {
        const stats = slide.statistics.slice(0, 4);
        return (
          <div className="flex flex-1 flex-col gap-4 min-h-0">
            <div
              className="grid gap-3.5"
              style={{ gridTemplateColumns: `repeat(${Math.max(stats.length, 1)}, minmax(0, 1fr))` }}
            >
              {stats.map((st, i) => (
                <div
                  key={i}
                  className="flex flex-col justify-between rounded-xl border p-4"
                  style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                >
                  <div
                    className="text-[28px] font-bold tracking-tight"
                    style={{
                      color: i % 2 === 0 ? colors.primary : colors.secondary,
                      fontFamily: headingFont,
                    }}
                  >
                    {st.value}
                  </div>
                  <div className="mt-2">
                    <p className="text-[13px] font-semibold" style={{ color: colors.textPrimary }}>
                      {st.label}
                    </p>
                    {(st.context || st.sourceKey) && (
                      <p className="mt-1 text-[11px]" style={{ color: colors.textSecondary }}>
                        {st.context}
                        {st.sourceKey ? ` [${st.sourceKey}]` : ""}
                        {st.isEstimate ? " (Est.)" : ""}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {slide.bulletPoints.length > 0 && (
              <div
                className="flex-1 rounded-xl border p-4"
                style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
              >
                <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-[12.5px]">
                  {slide.bulletPoints.slice(0, 4).map((b, i) => (
                    <li key={i} className="flex items-start gap-2" style={{ color: colors.textPrimary }}>
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: colors.primary }}
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      }

      case "data_visualization":
      case "bar_chart":
      case "line_chart":
      case "pie_chart":
        return (
          <div className="grid flex-1 grid-cols-12 gap-4 min-h-0">
            <div
              className="col-span-8 flex flex-col rounded-xl border p-4"
              style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            >
              {slide.chartSpec ? (
                <SlideChart
                  spec={slide.chartSpec}
                  palette={colors.chartPalette}
                  textPrimary={colors.textPrimary}
                  textSecondary={colors.textSecondary}
                  borderColor={colors.border}
                  interactive={!editable}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm" style={{ color: colors.textSecondary }}>
                  No chart dataset assigned. Add data in the Chart inspector.
                </div>
              )}
            </div>
            <div
              className="col-span-4 flex flex-col rounded-xl border p-4"
              style={{ backgroundColor: colors.surfaceAlt, borderColor: colors.border }}
            >
              <p
                className="mb-3 text-[13.5px] font-semibold"
                style={{ color: colors.textPrimary, fontFamily: headingFont }}
              >
                Key Insights
              </p>
              <ul className="space-y-2.5 text-[12.5px]" style={{ color: colors.textSecondary }}>
                {(slide.bulletPoints.length ? slide.bulletPoints : [slide.mainContent])
                  .filter(Boolean)
                  .slice(0, 5)
                  .map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: colors.primary }}
                      />
                      <span className="leading-snug">{b}</span>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        );

      case "quote":
        return (
          <div className="flex flex-1 items-center justify-center px-8">
            <div
              className="w-full rounded-xl border border-l-[6px] p-8"
              style={{
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                borderRightColor: colors.border,
                borderBottomColor: colors.border,
                borderLeftColor: colors.primary,
              }}
            >
              <QuoteIcon className="mb-4 h-7 w-7 opacity-40" style={{ color: colors.primary }} />
              {renderEditableText(
                slide.quoteText || slide.mainContent,
                (quoteText) => patch({ quoteText }),
                { color: colors.textPrimary, fontFamily: headingFont },
                "text-[22px] italic leading-relaxed",
                true
              )}
              {(slide.quoteAuthor || editable) &&
                renderEditableText(
                  slide.quoteAuthor ? `— ${slide.quoteAuthor}` : "",
                  (val) => patch({ quoteAuthor: val.replace(/^—\s*/, "") }),
                  { color: colors.primary },
                  "mt-4 text-[14px] font-semibold"
                )}
            </div>
          </div>
        );

      case "case_study": {
        const cs = slide.caseStudy || {
          organization: slide.subtitle || "Case Study",
          challenge: slide.bulletPoints[0] || slide.mainContent,
          solution: slide.bulletPoints[1] || "Targeted intervention",
          outcome: slide.bulletPoints[2] || "Verified outcome",
        };
        const cols = [
          { label: "CHALLENGE", text: cs.challenge, color: colors.secondary },
          { label: "SOLUTION", text: cs.solution, color: colors.primary },
          { label: "OUTCOME", text: cs.outcome, color: colors.secondary },
        ];
        return (
          <div className="flex flex-1 flex-col gap-3 min-h-0">
            <div className="text-[14px] font-semibold" style={{ color: colors.primary }}>
              {cs.organization}
            </div>
            <div className="grid flex-1 grid-cols-3 gap-4 min-h-0">
              {cols.map((c, i) => (
                <div
                  key={i}
                  className="flex flex-col rounded-xl border p-4"
                  style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                >
                  <span
                    className="mb-2 text-[11px] font-bold tracking-wider"
                    style={{ color: c.color }}
                  >
                    {c.label}
                  </span>
                  <p className="text-[13px] leading-relaxed" style={{ color: colors.textPrimary }}>
                    {c.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "infographic": {
        if (slide.diagramSpec) {
          return (
            <div className="flex flex-1 flex-col gap-3 min-h-0">
              {slide.mainContent && (
                <p className="text-[13px] leading-snug" style={{ color: colors.textSecondary }}>
                  {slide.mainContent}
                </p>
              )}
              <div
                className="flex-1 overflow-hidden rounded-xl border p-3"
                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
              >
                <DiagramRenderer
                  spec={slide.diagramSpec}
                  primaryColor={colors.primary}
                  secondaryColor={colors.secondary}
                  surfaceColor={colors.surface}
                  textColor={colors.textPrimary}
                  mutedColor={colors.textSecondary}
                  borderColor={colors.border}
                  isDark={colors.isDark}
                />
              </div>
            </div>
          );
        }
        const nodes = slide.bulletPoints.slice(0, 4);
        return (
          <div className="flex flex-1 flex-col gap-3.5 min-h-0">
            {slide.mainContent && (
              <p className="text-[13.5px] leading-relaxed" style={{ color: colors.textSecondary }}>
                {slide.mainContent}
              </p>
            )}
            <div className="grid flex-1 grid-cols-2 gap-3.5 min-h-0">
              {nodes.map((node, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3.5 rounded-xl border p-4"
                  style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                    style={{ backgroundColor: i % 2 === 0 ? colors.primary : colors.secondary }}
                  >
                    0{i + 1}
                  </span>
                  <p className="text-[13px] leading-snug" style={{ color: colors.textPrimary }}>
                    {node}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "image_led": {
        const mediaLeft = slide.visualArrangement === "media_left";
        return (
          <div className="grid flex-1 grid-cols-12 gap-5 min-h-0">
            <div className={cn("col-span-7 min-h-0", mediaLeft ? "order-1" : "order-2")}>
              {renderVisualMediaBox()}
            </div>
            <div className={cn("col-span-5 flex flex-col justify-center", mediaLeft ? "order-2" : "order-1")}>
              {slide.mainContent && (
                <p className="mb-3 text-[14px] font-medium leading-relaxed" style={{ color: colors.textPrimary }}>
                  {slide.mainContent}
                </p>
              )}
              <ul className="space-y-2">
                {slide.bulletPoints.slice(0, 4).map((b, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[12.5px]" style={{ color: colors.textSecondary }}>
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: colors.primary }} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      }

      case "references":
        return (
          <div
            className="flex-1 overflow-hidden rounded-xl border p-5"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
          >
            <ol className="space-y-2 text-[11.5px]" style={{ color: colors.textSecondary }}>
              {slide.bulletPoints.slice(0, 9).map((refLine, i) => (
                <li key={i} className="flex items-start gap-2 leading-snug">
                  <span className="font-mono text-[11px] font-semibold" style={{ color: colors.primary }}>
                    [{i + 1}]
                  </span>
                  <span className="break-all">{refLine}</span>
                </li>
              ))}
            </ol>
          </div>
        );

      case "introduction":
      case "conclusion":
      case "text_image":
      default: {
        const hasImage = Boolean(slide.imageSuggestion);
        const mediaLeft = slide.visualArrangement === "media_left";
        return (
          <div className={cn("grid flex-1 gap-6 min-h-0", hasImage ? "grid-cols-12" : "grid-cols-1")}>
            <div
              className={cn(
                "flex flex-col",
                hasImage ? "col-span-7" : "col-span-1",
                hasImage && mediaLeft ? "order-2" : "order-1"
              )}
            >
              {(slide.mainContent || editable) &&
                renderEditableText(
                  slide.mainContent,
                  (mainContent) => patch({ mainContent }),
                  { color: colors.textPrimary, fontFamily: bodyFont },
                  "mb-4 text-[14.5px] leading-relaxed",
                  true
                )}
              <ul className="space-y-2.5">
                {slide.bulletPoints.slice(0, 6).map((b, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: colors.primary }}
                    />
                    {renderEditableText(
                      b,
                      (val) => {
                        const next = [...slide.bulletPoints];
                        next[i] = val;
                        patch({ bulletPoints: next });
                      },
                      { color: colors.textSecondary, fontFamily: bodyFont },
                      "text-[13.5px] leading-snug"
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {hasImage && slide.imageSuggestion && (
              <div className={cn("col-span-5 min-h-0", mediaLeft ? "order-1" : "order-2")}>
                {renderVisualMediaBox()}
              </div>
            )}
          </div>
        );
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn("relative aspect-video w-full overflow-hidden select-none", className)}
      style={{ backgroundColor: colors.background }}
    >
      <div
        style={{
          width: VIRTUAL_WIDTH,
          height: VIRTUAL_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          backgroundColor: colors.background,
          color: colors.textPrimary,
          fontFamily: bodyFont,
        }}
        className="absolute left-0 top-0 flex flex-col"
      >
        {slide.layoutType === "title" ||
        slide.layoutType === "minimal_title" ||
        slide.layoutType === "section_divider" ? (
          renderBody()
        ) : (
          <div className="flex h-full flex-col px-10 py-7">
            {renderHeader()}
            {renderBody()}
            {renderFooter()}
          </div>
        )}
      </div>
    </div>
  );
}
