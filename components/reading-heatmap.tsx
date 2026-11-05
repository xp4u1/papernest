"use client";
import HeatMap from "@uiw/react-heat-map";
import { useCallback, useState } from "react";

const RECT_SIZE = 10;
const RECT_SPACE = 2;
const WEEK_LABEL_WIDTH = 28;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_LABEL_OVERFLOW = 16;
const MONTH_LABEL_HEIGHT = 20;
const LEGEND_CELL_SIZE = 11;
const PANEL_COLORS = {
  0: "#ebedf0",
  50: "#9be9a8",
  100: "#40c463",
  150: "#30a14e",
  99999: "#216e39",
};

type HeatmapEntry = { date: string; count: number };

type Tooltip = { date: string; count: number; x: number; y: number } | null;

export default function ReadingHeatmap({ data }: { data: HeatmapEntry[] }) {
  const [tooltip, setTooltip] = useState<Tooltip>(null);

  const today = new Date();
  if (today.getHours() < 4) {
    today.setDate(today.getDate() - 1);
  }
  const oneYearAgo = new Date(today);
  oneYearAgo.setFullYear(today.getFullYear() - 1);

  const days = Math.round(
    (today.getTime() - oneYearAgo.getTime()) / ONE_DAY_MS,
  );

  const weeks = Math.ceil((days + oneYearAgo.getDay() + 1) / 7);

  const heatmapWidth =
    WEEK_LABEL_WIDTH + weeks * (RECT_SIZE + RECT_SPACE) + MONTH_LABEL_OVERFLOW;

  const rectRender = useCallback(
    (
      props: React.SVGProps<SVGRectElement>,
      value: { date?: string; count?: number },
    ) => (
      <rect
        {...props}
        onMouseEnter={(e) =>
          setTooltip({
            date: value.date ?? "",
            count: value.count ?? 0,
            x: e.clientX,
            y: e.clientY,
          })
        }
        onMouseLeave={() => setTooltip(null)}
      />
    ),
    [],
  );

  return (
    <>
      <div className="flex flex-row-reverse overflow-x-auto">
        <HeatMap
          value={data}
          startDate={oneYearAgo}
          endDate={today}
          weekLabels={["", "Mo", "", "Mi", "", "Fr", ""]}
          monthLabels={[
            "Jan",
            "Feb",
            "Mär",
            "Apr",
            "Mai",
            "Jun",
            "Jul",
            "Aug",
            "Sep",
            "Okt",
            "Nov",
            "Dez",
          ]}
          panelColors={PANEL_COLORS}
          rectSize={RECT_SIZE}
          space={RECT_SPACE}
          legendCellSize={0}
          height={MONTH_LABEL_HEIGHT + 7 * (RECT_SIZE + RECT_SPACE)}
          style={{ width: heatmapWidth, flexShrink: 0, marginRight: "auto" }}
          rectRender={rectRender}
        />
      </div>
      <div
        className="mt-2 flex gap-px"
        style={{ paddingLeft: WEEK_LABEL_WIDTH }}
      >
        {Object.values(PANEL_COLORS).map((color) => (
          <span
            key={color}
            style={{
              width: LEGEND_CELL_SIZE,
              height: LEGEND_CELL_SIZE,
              backgroundColor: color,
            }}
          />
        ))}
      </div>
      {tooltip && (
        <div
          className="fixed z-50 px-2 py-1.5 text-xs bg-popover text-popover-foreground border border-border rounded shadow-md pointer-events-none"
          style={{
            left: tooltip.x,
            top: tooltip.y - 52,
            transform: "translateX(-50%)",
          }}
        >
          <p className="font-medium">
            {tooltip.count > 0
              ? `${tooltip.count} Seiten gelesen`
              : "Keine Aktivität"}
          </p>
          <p className="text-muted-foreground">{formatDate(tooltip.date)}</p>
        </div>
      )}
    </>
  );
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split(/[-\/]/).map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("de-DE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
