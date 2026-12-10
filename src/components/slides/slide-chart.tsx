"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { ChartSpec } from "@/types/presentation";

export function SlideChart({
  spec,
  palette,
  textPrimary,
  textSecondary,
  borderColor,
  interactive = true,
}: {
  spec: ChartSpec;
  palette: string[];
  textPrimary: string;
  textSecondary: string;
  borderColor: string;
  interactive?: boolean;
}) {
  const data = spec.labels.map((label, idx) => {
    const row: Record<string, string | number> = { name: label, index: idx + 1 };
    spec.datasets.forEach((ds, dIdx) => {
      row[ds.label || `Series ${dIdx + 1}`] = ds.data[idx] ?? 0;
    });
    return row;
  });

  const Header = () => (
    <div className="mb-2 flex items-baseline justify-between gap-2">
      <p className="truncate text-sm font-semibold" style={{ color: textPrimary }}>
        {spec.title}
      </p>
      <div className="flex shrink-0 items-center gap-2 text-[11px]" style={{ color: textSecondary }}>
        {spec.unit && <span>{spec.unit}</span>}
        {spec.sourceKey && (
          <span className="font-mono font-semibold" style={{ color: palette[0] }}>
            [{spec.sourceKey}]
          </span>
        )}
      </div>
    </div>
  );

  if (spec.type === "pie" || spec.type === "doughnut") {
    const firstSeries = spec.datasets[0];
    const pieData = spec.labels.map((label, idx) => ({
      name: label,
      value: Math.max(0, firstSeries?.data[idx] ?? 0),
    }));

    return (
      <div className="flex h-full w-full flex-col">
        <Header />
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="44%"
                cy="50%"
                innerRadius={spec.type === "doughnut" ? 50 : 0}
                outerRadius={96}
                paddingAngle={spec.type === "doughnut" ? 3 : 1}
                isAnimationActive={false}
              >
                {pieData.map((_, idx) => (
                  <Cell key={idx} fill={palette[idx % palette.length]} />
                ))}
              </Pie>
              {interactive && <Tooltip />}
              <Legend
                layout="vertical"
                verticalAlign="middle"
                align="right"
                wrapperStyle={{ fontSize: "11.5px", color: textPrimary }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (spec.type === "radar") {
    return (
      <div className="flex h-full w-full flex-col">
        <Header />
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data} cx="50%" cy="50%" outerRadius="72%">
              <PolarGrid stroke={borderColor} />
              <PolarAngleAxis dataKey="name" tick={{ fill: textSecondary, fontSize: 11 }} />
              <PolarRadiusAxis tick={{ fill: textSecondary, fontSize: 10 }} />
              {interactive && <Tooltip />}
              {spec.datasets.length > 1 && (
                <Legend wrapperStyle={{ fontSize: "11.5px", color: textPrimary }} />
              )}
              {spec.datasets.map((ds, dIdx) => {
                const color = ds.color || palette[dIdx % palette.length];
                return (
                  <Radar
                    key={ds.label || dIdx}
                    name={ds.label || `Series ${dIdx + 1}`}
                    dataKey={ds.label || `Series ${dIdx + 1}`}
                    stroke={color}
                    fill={color}
                    fillOpacity={0.28}
                    isAnimationActive={false}
                  />
                );
              })}
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (spec.type === "scatter") {
    const firstKey = spec.datasets[0]?.label || "Series 1";
    const scatterData = spec.labels.map((lbl, idx) => ({
      x: idx + 1,
      y: spec.datasets[0]?.data[idx] ?? 0,
      name: lbl,
    }));

    return (
      <div className="flex h-full w-full flex-col">
        <Header />
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
              <CartesianGrid stroke={borderColor} strokeDasharray="3 3" opacity={0.5} />
              <XAxis
                type="number"
                dataKey="x"
                name={spec.xAxisLabel || "Index"}
                tick={{ fill: textSecondary, fontSize: 11 }}
                stroke={borderColor}
              />
              <YAxis
                type="number"
                dataKey="y"
                name={spec.yAxisLabel || firstKey}
                tick={{ fill: textSecondary, fontSize: 11 }}
                stroke={borderColor}
              />
              <ZAxis range={[90, 90]} />
              {interactive && <Tooltip cursor={{ strokeDasharray: "3 3" }} />}
              <Scatter name={firstKey} data={scatterData} fill={palette[0]} isAnimationActive={false} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (spec.type === "area") {
    return (
      <div className="flex h-full w-full flex-col">
        <Header />
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid stroke={borderColor} strokeDasharray="3 3" opacity={0.5} />
              <XAxis dataKey="name" tick={{ fill: textSecondary, fontSize: 11 }} stroke={borderColor} />
              <YAxis tick={{ fill: textSecondary, fontSize: 11 }} stroke={borderColor} />
              {interactive && <Tooltip />}
              {spec.datasets.length > 1 && (
                <Legend wrapperStyle={{ fontSize: "11.5px", color: textPrimary }} />
              )}
              {spec.datasets.map((ds, dIdx) => {
                const color = ds.color || palette[dIdx % palette.length];
                return (
                  <Area
                    key={ds.label || dIdx}
                    type="monotone"
                    dataKey={ds.label || `Series ${dIdx + 1}`}
                    stroke={color}
                    fill={color}
                    fillOpacity={0.22}
                    strokeWidth={2.5}
                    isAnimationActive={false}
                  />
                );
              })}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (spec.type === "line") {
    return (
      <div className="flex h-full w-full flex-col">
        <Header />
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid stroke={borderColor} strokeDasharray="3 3" opacity={0.5} />
              <XAxis dataKey="name" tick={{ fill: textSecondary, fontSize: 11 }} stroke={borderColor} />
              <YAxis tick={{ fill: textSecondary, fontSize: 11 }} stroke={borderColor} />
              {interactive && <Tooltip />}
              {spec.datasets.length > 1 && (
                <Legend wrapperStyle={{ fontSize: "11.5px", color: textPrimary }} />
              )}
              {spec.datasets.map((ds, dIdx) => (
                <Line
                  key={ds.label || dIdx}
                  type="monotone"
                  dataKey={ds.label || `Series ${dIdx + 1}`}
                  stroke={ds.color || palette[dIdx % palette.length]}
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (spec.type === "horizontal_bar") {
    return (
      <div className="flex h-full w-full flex-col">
        <Header />
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 8, right: 18, left: 24, bottom: 8 }}
            >
              <CartesianGrid stroke={borderColor} strokeDasharray="3 3" opacity={0.5} />
              <XAxis type="number" tick={{ fill: textSecondary, fontSize: 11 }} stroke={borderColor} />
              <YAxis
                type="category"
                dataKey="name"
                width={96}
                tick={{ fill: textSecondary, fontSize: 11 }}
                stroke={borderColor}
              />
              {interactive && <Tooltip />}
              {spec.datasets.length > 1 && (
                <Legend wrapperStyle={{ fontSize: "11.5px", color: textPrimary }} />
              )}
              {spec.datasets.map((ds, dIdx) => (
                <Bar
                  key={ds.label || dIdx}
                  dataKey={ds.label || `Series ${dIdx + 1}`}
                  fill={ds.color || palette[dIdx % palette.length]}
                  radius={[0, 4, 4, 0]}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col">
      <Header />
      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
            <CartesianGrid stroke={borderColor} strokeDasharray="3 3" opacity={0.5} />
            <XAxis dataKey="name" tick={{ fill: textSecondary, fontSize: 11 }} stroke={borderColor} />
            <YAxis tick={{ fill: textSecondary, fontSize: 11 }} stroke={borderColor} />
            {interactive && <Tooltip />}
            {spec.datasets.length > 1 && (
              <Legend wrapperStyle={{ fontSize: "11.5px", color: textPrimary }} />
            )}
            {spec.datasets.map((ds, dIdx) => (
              <Bar
                key={ds.label || dIdx}
                dataKey={ds.label || `Series ${dIdx + 1}`}
                fill={ds.color || palette[dIdx % palette.length]}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
