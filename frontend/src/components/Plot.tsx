import { useEffect, useRef } from "react";
import Plotly from "plotly.js-basic-dist-min";

interface PlotProps {
  data: Record<string, unknown>[];
  layout?: Record<string, unknown>;
  height?: number;
  ariaLabel: string;
}

const BASE_LAYOUT: Record<string, unknown> = {
  margin: { l: 56, r: 20, t: 16, b: 52 },
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "rgba(0,0,0,0)",
  font: { family: "Inter, system-ui, sans-serif", size: 12, color: "#334155" },
  hoverlabel: { bgcolor: "#0f172a", font: { color: "#f8fafc", size: 12 } },
  xaxis: { gridcolor: "#e2e8f0", zerolinecolor: "#cbd5e1" },
  yaxis: { gridcolor: "#e2e8f0", zerolinecolor: "#cbd5e1" },
};

const CONFIG = {
  responsive: true,
  displaylogo: false,
  modeBarButtonsToRemove: ["lasso2d", "select2d", "autoScale2d"],
};

/** Bọc Plotly (bundle basic: bar + scatter) cho React. */
export function Plot({ data, layout = {}, height = 340, ariaLabel }: PlotProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    void Plotly.react(
      element,
      data as never,
      { ...BASE_LAYOUT, ...layout, height, autosize: true } as never,
      CONFIG as never,
    );
    return () => {
      Plotly.purge(element);
    };
  }, [data, layout, height]);

  return <div className="plot" ref={ref} style={{ height }} role="img" aria-label={ariaLabel} />;
}
