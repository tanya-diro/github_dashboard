"use client";

import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

export function TrendChart({ data }: { data: { date: string; repos: number | null }[] }) {
  if (!data.length) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        Not enough scan history yet for a trend chart.
      </p>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#94a3b8" />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              borderColor: "#e2e8f0",
              fontSize: 12,
            }}
          />
          <Line type="monotone" dataKey="repos" stroke="#6366f1" strokeWidth={2} dot={false} name="Repos scanned" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
