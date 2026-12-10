import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);

export function TechnologyDistribution({
  rows,
}: {
  rows: { category: string; count: number }[];
}) {
  const element = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!element.current) return;
    const chart = echarts.init(element.current, undefined, {
      renderer: "canvas",
    });
    const update = () => {
      const style = getComputedStyle(document.documentElement);
      const muted = style.getPropertyValue("--muted").trim();
      const border = style.getPropertyValue("--border").trim();
      chart.setOption({
        animationDuration: window.matchMedia("(prefers-reduced-motion: reduce)")
          .matches
          ? 0
          : 350,
        grid: { left: 145, right: 38, top: 14, bottom: 18 },
        xAxis: {
          type: "value",
          max: Math.max(...rows.map((row) => row.count)) + 2,
          splitLine: { show: false },
          axisLabel: { show: false },
          axisLine: { show: false },
          axisTick: { show: false },
        },
        yAxis: {
          type: "category",
          inverse: true,
          data: rows.map((row) => row.category),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: muted,
            fontFamily: "Plus Jakarta Sans Variable",
            fontSize: 11,
          },
        },
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (items: { axisValue: string; value: number }[]) =>
            `${items[0].axisValue}: ${items[0].value} profil`,
        },
        series: [
          {
            type: "bar",
            barWidth: 24,
            data: rows.map((row, index) => ({
              value: row.count,
              itemStyle: {
                color: index === 0 ? "#FF8A00" : "#FFCA28",
                borderRadius: [0, 7, 7, 0],
              },
            })),
            label: {
              show: true,
              position: "right",
              color: muted,
              fontFamily: "Plus Jakarta Sans Variable",
              fontWeight: 700,
            },
            backgroundStyle: { color: border },
            showBackground: true,
          },
        ],
      });
    };
    update();
    const resize = new ResizeObserver(() => chart.resize());
    resize.observe(element.current);
    const theme = new MutationObserver(update);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => {
      theme.disconnect();
      resize.disconnect();
      chart.dispose();
    };
  }, [rows]);

  return (
    <div
      className="distribution-chart"
      ref={element}
      role="img"
      aria-label={rows
        .map((row) => `${row.category}: ${row.count} profil`)
        .join("; ")}
    >
      <span className="sr-only">
        Distribusi profil teknologi menurut kategori
      </span>
    </div>
  );
}
