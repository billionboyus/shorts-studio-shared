'use client';
/**
 * Daily views as bars (Shorts and long-form stacked when the split is known), with three
 * gridlines, a dashed line at the daily average and about seven day labels whatever the range.
 * Hovering (or arrow keys once focused) highlights a day's column, fades the others and shows that
 * day's figures in a small card. SVG with sizes as attributes, since the CSP blocks inline styles;
 * colors come from CSS classes.
 */
import {ChartTooltip, TooltipRow, useChartHover} from '@/components/ui/ChartHover';
import {formatCount, formatDayLong, formatNumber} from '@/lib/format';
import type {AnalyticsDaySummary} from '@/types';

const width = 900;
const height = 230;
const left = 40;
const bottom = 26;
const top = 14;

/**
 * A round top for the axis, at least the largest value: 1, 2, 3, 4, 5, 6 or 8 times a power of
 * ten, so the tallest bar fills most of the chart and the halfway line stays a round number.
 */
function niceMax(value: number) {
  if (value <= 0) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 3, 4, 5, 6, 8, 10].find(factor => factor * power >= value) ?? 10;
  return step * power;
}

const shortDay = (day: string) =>
  new Date(day + 'T12:00:00').toLocaleDateString(undefined, {month: 'short', day: 'numeric'});

export function ViewsChart({days, split}: {days: AnalyticsDaySummary[]; split: boolean}) {
  const max = niceMax(Math.max(...days.map(day => day.views)));
  const plotHeight = height - top - bottom;
  const slot = (width - left) / days.length;
  const bar = Math.max(2, slot * 0.68);
  const radius = Math.min(3, bar / 3);
  const y = (value: number) => top + plotHeight - (value / max) * plotHeight;
  const every = Math.ceil(days.length / 7);
  const average = days.reduce((sum, day) => sum + day.views, 0) / Math.max(1, days.length);
  const summary = days.map(day => `${day.day}: ${day.views} views`).join('; ');
  const {index, anchor, svgProps} = useChartHover({count: days.length, width, left, slot});
  const hovered = index === null ? null : days[index];
  const hoveredShorts = hovered && split ? (hovered.shortsViews ?? 0) : 0;

  return (
    <figure className="chart chart-interactive">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Daily views. ${summary}`}
        {...svgProps}
      >
        {[0, 0.5, 1].map(share => (
          <g key={share}>
            <line
              className={share ? 'chart-grid' : 'chart-axis'}
              x1={left}
              x2={width}
              y1={y(max * share)}
              y2={y(max * share)}
            />
            <text className="chart-label" x={left - 8} y={y(max * share) + 4} textAnchor="end">
              {formatCount(max * share)}
            </text>
          </g>
        ))}
        {index !== null && (
          <rect
            className="chart-hover-band"
            x={left + index * slot}
            y={top - 6}
            width={slot}
            height={plotHeight + 6}
            rx={Math.min(6, slot / 4)}
          />
        )}
        {days.map((day, dayIndex) => {
          const x = left + dayIndex * slot + (slot - bar) / 2;
          const shorts = split ? (day.shortsViews ?? 0) : 0;
          const other = day.views - shorts;
          const faded = index !== null && index !== dayIndex ? ' chart-faded' : '';
          return (
            <g key={day.day} className={`chart-bar${faded}`}>
              {shorts > 0 && (
                <rect
                  className="chart-short"
                  x={x}
                  y={y(shorts)}
                  width={bar}
                  height={y(0) - y(shorts)}
                  rx={radius}
                />
              )}
              {other > 0 && (
                <rect
                  className="chart-long"
                  x={x}
                  y={y(shorts + other)}
                  width={bar}
                  height={y(shorts) - y(shorts + other)}
                  rx={radius}
                />
              )}
              {dayIndex % every === 0 && (
                <text
                  className={`chart-label${index === dayIndex ? ' chart-label-active' : ''}`}
                  x={left + dayIndex * slot + slot / 2}
                  y={height - 8}
                  textAnchor="middle"
                >
                  {shortDay(day.day)}
                </text>
              )}
            </g>
          );
        })}
        {average > 0 && (
          <g className="chart-average">
            <line x1={left} x2={width} y1={y(average)} y2={y(average)} />
            <text x={left + 6} y={y(average) - 5}>
              Avg {formatCount(Math.round(average))}/day
            </text>
          </g>
        )}
      </svg>
      <ChartTooltip anchor={anchor}>
        {hovered && (
          <>
            <p className="chart-tooltip-title">{formatDayLong(hovered.day)}</p>
            {split && (
              <>
                <TooltipRow
                  swatch="legend-short"
                  label="Shorts"
                  value={formatNumber(hoveredShorts)}
                />
                <TooltipRow
                  swatch="legend-long"
                  label="Long-form"
                  value={formatNumber(hovered.views - hoveredShorts)}
                />
              </>
            )}
            <TooltipRow
              swatch={split ? undefined : 'legend-long'}
              label="Views"
              value={formatNumber(hovered.views)}
              strong
            />
            {average > 0 && (
              <p className="chart-tooltip-note">
                {hovered.views >= average ? '▲' : '▼'}{' '}
                {Math.abs(Math.round(((hovered.views - average) / average) * 100))}%{' '}
                {hovered.views >= average ? 'above' : 'below'} average
              </p>
            )}
          </>
        )}
      </ChartTooltip>
      <figcaption className="chart-legend">
        {split ? (
          <>
            <span className="legend-item">
              <span className="legend-swatch legend-short" aria-hidden="true" />
              Shorts
            </span>
            <span className="legend-item">
              <span className="legend-swatch legend-long" aria-hidden="true" />
              Long-form and live
            </span>
          </>
        ) : (
          <span className="legend-item">
            <span className="legend-swatch legend-long" aria-hidden="true" />
            Views
          </span>
        )}
        <span className="legend-item">
          <span className="legend-line" aria-hidden="true" />
          Daily average
        </span>
        <span className="legend-hint">Hover a day for its numbers</span>
      </figcaption>
    </figure>
  );
}
