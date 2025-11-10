import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { StatCard as StatCardType } from '@/lib/types';
import { ArrowDown, ArrowUp } from 'lucide-react';

export function StatCard({ label, value, change, changeType, icon: Icon }: StatCardType) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{label}</CardTitle>
        <Icon className="h-5 w-5 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {change && (
          <p className="text-xs text-muted-foreground flex items-center">
            <span className={cn(
              "mr-1 flex items-center gap-1",
              changeType === 'increase' && "text-green-600",
              changeType === 'decrease' && "text-red-600",
            )}>
              {changeType === 'increase' && <ArrowUp className="h-4 w-4" />}
              {changeType === 'decrease' && <ArrowDown className="h-4 w-4" />}
              {change}
            </span>
             vs. last month
          </p>
        )}
      </CardContent>
    </Card>
  );
}
