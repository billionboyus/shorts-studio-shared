'use client';
/**
 * Uploads per day as a stacked bar chart: the last 7 days (what went public) and the next 7 (what
 * is scheduled, drawn lighter), Shorts and long-form stacked. `wide` spreads the days out for a
 * full-width panel, so the chart keeps the same height as in a narrow one. Hovering (or arrow keys
 * once focused) highlights a day and shows its counts in a small card. Drawn as SVG with sizes as
 * attributes, since the CSP blocks inline styles; colors come from CSS classes.
 */
import {ChartTooltip, TooltipRow, useChartHover} from '@/components/ui/ChartHover';
import {formatDayLong} from '@/lib/format';
import type {DayCount} from '@/types';

const chartHeight = 110;
const top = 18;
const labelSpace = 34;

/** The weekday letter and day of month of a YYYY-MM-DD day. */
function dayLabels(day: string) {
  const date = new Date(day + 'T12:00:00');
  return {
    weekday: date.toLocaleDateString(undefined, {weekday: 'short'}),
    date: String(date.getDate()),
  };
}

export function ActivityChart({days, wide = false}: {days: DayCount[]; wide?: boolean}) {
  const slot = wide ? 76 : 40;
  const barWidth = wide ? 30 : 22;
  const most = Math.max(1, ...days.map(entry => entry.shorts + entry.long));
  const scale = (count: number) => (count / most) * (chartHeight - top);
  const todayIndex = days.findIndex(entry => entry.upcoming) - 1;
  const width = days.length * slot;
  const summary = days
    .map(entry => `${entry.day}: ${entry.shorts} Shorts, ${entry.long} long-form`)
    .join('; ');
  const {index, anchor, svgProps} = useChartHover({count: days.length, width, slot});
  const hovered = index === null ? null : days[index];

  return (
    <figure className={`chart chart-interactive${wide ? ' chart-wide' : ''}`}>
      <svg
        viewBox={`0 0 ${width} ${chartHeight + labelSpace}`}
        role="img"
        aria-label={`Uploads per day. ${summary}`}
        preserveAspectRatio="xMidYMid meet"
        {...svgProps}
      >
        <line className="chart-axis" x1={0} x2={width} y1={chartHeight} y2={chartHeight} />
        {todayIndex >= 0 && (
          <rect
            className="chart-today"
            x={todayIndex * slot + 2}
            y={0}
            width={slot - 4}
            height={chartHeight + labelSpace}
            rx={8}
          />
        )}
        {index !== null && (
          <rect
            className="chart-hover-band"
            x={index * slot + 2}
            y={0}
            width={slot - 4}
            height={chartHeight + labelSpace}
            rx={8}
          />
        )}
        {days.map((entry, dayIndex) => {
          const x = dayIndex * slot + (slot - barWidth) / 2;
          const longHeight = scale(entry.long);
          const shortHeight = scale(entry.shorts);
          const total = entry.shorts + entry.long;
          const labels = dayLabels(entry.day);
          const tone = entry.upcoming ? ' chart-upcoming' : '';
          const faded = index !== null && index !== dayIndex ? ' chart-faded' : '';
          return (
            <g key={entry.day} className={`chart-bar${faded}`}>
              {entry.shorts > 0 && (
                <rect
                  className={`chart-short${tone}`}
                  x={x}
                  y={chartHeight - shortHeight}
                  width={barWidth}
                  height={shortHeight}
                  rx={3}
                />
              )}
              {entry.long > 0 && (
                <rect
                  className={`chart-long${tone}`}
                  x={x}
                  y={chartHeight - shortHeight - longHeight}
                  width={barWidth}
                  height={longHeight}
                  rx={3}
                />
              )}
              {total > 0 && (
                <text
                  className="chart-count"
                  x={x + barWidth / 2}
                  y={chartHeight - shortHeight - longHeight - 5}
                  textAnchor="middle"
                >
                  {total}
                </text>
              )}
              <text
                className="chart-label"
                x={dayIndex * slot + slot / 2}
                y={chartHeight + 15}
                textAnchor="middle"
              >
                {dayIndex === todayIndex ? 'Today' : labels.weekday}
              </text>
              <text
                className="chart-label chart-label-date"
                x={dayIndex * slot + slot / 2}
                y={chartHeight + 28}
                textAnchor="middle"
              >
                {labels.date}
              </text>
            </g>
          );
        })}
      </svg>
      <ChartTooltip anchor={anchor}>
        {hovered && (
          <>
            <p className="chart-tooltip-title">
              {formatDayLong(hovered.day)}
              {index === todayIndex && <span className="chart-tooltip-tag">Today</span>}
              {hovered.upcoming && <span className="chart-tooltip-tag">Scheduled</span>}
            </p>
            <TooltipRow swatch="legend-short" label="Shorts" value={String(hovered.shorts)} />
            <TooltipRow swatch="legend-long" label="Long-form" value={String(hovered.long)} />
            <TooltipRow
              label={hovered.upcoming ? 'Scheduled' : 'Published'}
              value={String(hovered.shorts + hovered.long)}
              strong
            />
          </>
        )}
      </ChartTooltip>
      <figcaption className="chart-legend">
        <span className="legend-item">
          <span className="legend-swatch legend-short" aria-hidden="true" />
          Shorts
        </span>
        <span className="legend-item">
          <span className="legend-swatch legend-long" aria-hidden="true" />
          Long-form
        </span>
        <span className="legend-item">
          <span className="legend-swatch legend-upcoming" aria-hidden="true" />
          Scheduled
        </span>
      </figcaption>
    </figure>
  );
}
