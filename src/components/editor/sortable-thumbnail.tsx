"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, GripVertical, Trash2 } from "lucide-react";
import type { PresentationCustomization, SlideContent } from "@/types/presentation";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { cn } from "@/lib/utils";

export function SortableThumbnail({
  id,
  slide,
  totalSlides,
  templateId,
  customization,
  isSelected,
  canDelete,
  onSelect,
  onDuplicate,
  onDelete,
}: {
  id: string;
  slide: SlideContent;
  totalSlides: number;
  templateId: string;
  customization?: Partial<PresentationCustomization>;
  isSelected: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group relative rounded-xl border bg-surface p-2 transition-all",
        isSelected
          ? "border-primary ring-2 ring-primary/25"
          : "border-border hover:border-primary/40",
        isDragging && "opacity-60 z-20 shadow-lg"
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="cursor-grab rounded p-0.5 text-muted hover:bg-surface-muted hover:text-foreground active:cursor-grabbing"
            title="Drag to reorder"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-[11px] font-semibold text-muted">
            {String(slide.slideNumber).padStart(2, "0")}
          </span>
        </div>

        <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate slide"
            className="rounded p-1 text-muted hover:bg-surface-muted hover:text-foreground cursor-pointer"
          >
            <Copy className="h-3 w-3" />
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              title="Delete slide"
              className="rounded p-1 text-muted hover:bg-destructive/10 hover:text-destructive cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onSelect}
        className="block w-full overflow-hidden rounded-lg border border-border cursor-pointer"
      >
        <SlideCanvas
          slide={slide}
          totalSlides={totalSlides}
          templateId={templateId}
          customization={customization}
        />
      </button>
    </div>
  );
}
