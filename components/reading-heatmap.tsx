"use client";
import HeatMap from "@uiw/react-heat-map";
import { useCallback, useState } from "react";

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
        panelColors={{
          0: "#ebedf0",
          50: "#9be9a8",
          100: "#40c463",
          150: "#30a14e",
          99999: "#216e39",
        }}
        rectSize={10}
        space={2}
        style={{ width: "100%" }}
        rectRender={rectRender}
      />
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
