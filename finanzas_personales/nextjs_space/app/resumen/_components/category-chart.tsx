'use client';

import { ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip } from 'recharts';

const COLORS = ['#2A9D8F', '#E76F51', '#F4A261', '#8B5CF6', '#3B82F6', '#EC4899', '#10B981', '#F59E0B'];

interface Props {
  data: Array<{ categoryName: string; spent: number }>;
}

export default function CategoryChart({ data }: Props) {
  const chartData = (data ?? []).map((d: any, i: number) => ({
    name: d?.categoryName ?? '',
    value: d?.spent ?? 0,
    fill: COLORS[i % COLORS.length],
  }));

  if (chartData.length === 0) return <p className="text-sm text-muted-foreground text-center pt-20">Sin datos</p>;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={80}
          innerRadius={40}
          paddingAngle={2}
          strokeWidth={0}
        >
          {chartData.map((entry: any, index: number) => (
            <Cell key={index} fill={entry?.fill} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: any) => {
            const v = Number(value) || 0;
            return v.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2 });
          }}
          contentStyle={{ fontSize: 11 }}
        />
        <Legend
          verticalAlign="top"
          wrapperStyle={{ fontSize: 11 }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
