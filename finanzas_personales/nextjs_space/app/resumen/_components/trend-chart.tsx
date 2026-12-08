'use client';

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

interface Props {
  data: Array<{ month: string; income: number; expense: number }>;
}

export default function TrendChart({ data }: Props) {
  const chartData = (data ?? []).map((d: any) => {
    const parts = (d?.month ?? '').split('-');
    return {
      name: parts?.length === 2 ? `${parts[1]}/${parts[0]?.slice(2)}` : d?.month,
      Ingresos: d?.income ?? 0,
      Gastos: d?.expense ?? 0,
    };
  });

  if (chartData.length === 0) return <p className="text-sm text-muted-foreground text-center pt-20">Sin datos</p>;

  const formatK = (v: number) => {
    if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
    if (v >= 1000) return `${(v / 1000).toFixed(0)}k`;
    return String(v);
  };

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 20 }}>
        <XAxis
          dataKey="name"
          tickLine={false}
          tick={{ fontSize: 10 }}
          interval="preserveStartEnd"
          angle={-45}
          textAnchor="end"
          height={50}
        />
        <YAxis tickLine={false} tick={{ fontSize: 10 }} tickFormatter={formatK} width={45} />
        <Tooltip contentStyle={{ fontSize: 11 }} formatter={(v: any) => Number(v || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 0 })} />
        <Bar dataKey="Ingresos" fill="#10B981" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Gastos" fill="#EF4444" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
