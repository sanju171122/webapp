
'use client';

import { Pie, PieChart, Cell } from 'recharts';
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
    label: 'Interventions',
  },
  'Accepted': {
    label: 'Accepted',
    color: 'hsl(var(--chart-1))',
  },
  'Not Accepted': {
    label: 'Not Accepted',
    color: 'hsl(var(--chart-3))',
  },
  'Pending': {
    label: 'Pending',
    color: 'hsl(var(--chart-5))',
  },
} satisfies ChartConfig;

interface ChartData {
    name: string;
    value: number;
    fill: string;
}

interface InterventionOutcomeChartProps {
    data: ChartData[];
}

export function InterventionOutcomeChart({ data }: InterventionOutcomeChartProps) {
  return (
      <ChartContainer config={chartConfig} className="min-h-[200px] w-full h-full">
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={60}>
            {data?.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Pie>
          <ChartLegend
            content={<ChartLegendContent nameKey="name" />}
            className="-translate-y-2 flex-wrap gap-2 [&>*]:basis-1/4 [&>*]:justify-center"
          />
        </PieChart>
      </ChartContainer>
  );
}
