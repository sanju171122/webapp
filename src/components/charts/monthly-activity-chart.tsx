
'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';

const chartConfig = {
  interventions: {
    label: 'Total',
    color: 'hsl(var(--chart-1))',
  },
  accepted: {
    label: 'Accepted',
    color: 'hsl(var(--chart-2))',
  },
} satisfies ChartConfig;

interface ChartData {
    month: string;
    interventions: number;
    accepted: number;
}

interface MonthlyActivityChartProps {
    data: ChartData[];
}

export function MonthlyActivityChart({ data }: MonthlyActivityChartProps) {
  return (
      <ChartContainer config={chartConfig} className="min-h-[200px] w-full h-full">
        <BarChart accessibilityLayer data={data}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="month"
            tickLine={false}
            tickMargin={10}
            axisLine={false}
            tickFormatter={(value) => value.slice(0, 3)}
          />
          <YAxis />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="interventions" fill="var(--color-interventions)" radius={4} />
          <Bar dataKey="accepted" fill="var(--color-accepted)" radius={4} />
        </BarChart>
      </ChartContainer>
  );
}
