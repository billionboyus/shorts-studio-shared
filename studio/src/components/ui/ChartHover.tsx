'use client';
/**
 * Hover for the bar charts: which day (column) the pointer or keyboard is on, and the small
 * tooltip card shown beside it. The chart is an SVG drawn in viewBox units across its figure's
 * full width; the tooltip is HTML laid over the figure, placed through CSSOM (the CSP blocks inline
 * style attributes) to the right of the column, or to its left when there is no room.
 */
import {useLayoutEffect, useRef, useState} from 'react';

/**
 * The hovered column of an SVG chart whose columns are `slot` units wide from `left`, out of a
 * `width`-unit viewBox. Arrow keys move it when the chart has focus; leaving clears it.
 */
export function useChartHover({
  count,
  width,
  left = 0,
  slot,
}: {
  count: number;
  width: number;
  left?: number;
  slot: number;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const at = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * width;
    setIndex(Math.min(count - 1, Math.max(0, Math.floor((x - left) / slot))));
  };
  const svgProps = {
    tabIndex: 0,
    onPointerMove: at,
    onPointerDown: at,
    onPointerLeave: () => setIndex(null),
    onBlur: () => setIndex(null),
    onKeyDown: (event: React.KeyboardEvent<SVGSVGElement>) => {
      const step = {ArrowRight: 1, ArrowLeft: -1}[event.key];
      if (step) {
        event.preventDefault();
        setIndex(current =>
          Math.min(count - 1, Math.max(0, (current ?? (step > 0 ? -1 : count)) + step)),
        );
      } else if (event.key === 'Escape') setIndex(null);
    },
  };
  /** The hovered column's centre as a share (0–1) of the chart's width. */
  const anchor = index === null ? null : (left + (index + 0.5) * slot) / width;
  return {index, anchor, svgProps};
}

/** The tooltip card for the hovered column; `anchor` is its centre as a share of the width. */
export function ChartTooltip({
  anchor,
  children,
}: {
  anchor: number | null;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tip = ref.current;
    const figure = tip?.parentElement;
    if (!tip || !figure || anchor === null) return;
    const gap = 14;
    const x = anchor * figure.clientWidth;
    const right = x + gap;
    tip.style.left = `${right + tip.offsetWidth <= figure.clientWidth ? right : Math.max(0, x - gap - tip.offsetWidth)}px`;
  });
  if (anchor === null) return null;
  return (
    <div ref={ref} className="chart-tooltip" role="status" aria-live="polite">
      {children}
    </div>
  );
}

/** One line of a tooltip: a colour swatch (by class), a name and its figure. */
export function TooltipRow({
  swatch,
  label,
  value,
  strong = false,
}: {
  swatch?: string;
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className={`chart-tooltip-row${strong ? ' chart-tooltip-total' : ''}`}>
      {swatch ? (
        <span className={`legend-swatch ${swatch}`} aria-hidden="true" />
      ) : (
        <span className="chart-tooltip-spacer" aria-hidden="true" />
      )}
      <span>{label}</span>
      <span className="chart-tooltip-value">{value}</span>
    </div>
  );
}
