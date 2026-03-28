"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function TechBarChart({ data }: { data: { name: string; count: number }[] }) {
  if (!data.length) {
    return <p className="py-6 text-center text-sm text-slate-500">No technology breakdown yet.</p>;
  }
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
          <YAxis
            type="category"
            dataKey="name"
            width={100}
            tick={{ fontSize: 11 }}
            stroke="#94a3b8"
          />
          <Tooltip
            contentStyle={{ borderRadius: 8, borderColor: "#e2e8f0", fontSize: 12 }}
            formatter={(value) => [`${value ?? 0} repos`, "Count"]}
          />
          <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} name="Repositories" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
