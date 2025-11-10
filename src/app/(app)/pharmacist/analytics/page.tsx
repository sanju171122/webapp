
'use client';

import { useMemo } from 'react';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MonthlyActivityChart } from '@/components/charts/monthly-activity-chart';
import { InterventionOutcomeChart } from '@/components/charts/intervention-outcome-chart';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import type { Intervention } from '@/lib/types';
import { subMonths, format } from 'date-fns';
import { Loader2 } from 'lucide-react';

export default function AnalyticsPage() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();

  const { data: interventions, isLoading: interventionsLoading } = useCollection<Intervention>(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, 'interventions'), where('userId', '==', user.uid));
  }, [user, firestore]);

  const monthlyActivityData = useMemo(() => {
    if (!interventions) return [];
    const now = new Date();
    const data: { [key: string]: { month: string; interventions: number; accepted: number } } = {};

    for (let i = 6; i >= 0; i--) {
      const date = subMonths(now, i);
      const monthKey = format(date, 'yyyy-MM');
      const monthName = format(date, 'MMM');
      data[monthKey] = { month: monthName, interventions: 0, accepted: 0 };
    }

    interventions.forEach(intervention => {
      let date: Date | null = null;
      if (intervention.createdAt) {
        if (typeof intervention.createdAt === 'number') {
          date = new Date(intervention.createdAt);
        } else if (intervention.createdAt && 'toDate' in intervention.createdAt) {
          // It's a Firebase Timestamp
          date = (intervention.createdAt as any).toDate();
        }

        if (date && !isNaN(date.getTime())) {
          const monthKey = format(date, 'yyyy-MM');
          if (data[monthKey]) {
            data[monthKey].interventions++;
            if (intervention.outcome === 'Accepted') {
              data[monthKey].accepted++;
            }
          }
        }
      }
    });

    return Object.values(data);
  }, [interventions]);

  const interventionOutcomeData = useMemo(() => {
    if (!interventions) return [];
    const outcomes = {
      Accepted: 0,
      'Not Accepted': 0,
      'Pending': 0,
    };
    interventions.forEach(i => {
        if(i.outcome === 'Accepted') outcomes.Accepted++;
        else if(i.outcome === 'Not Accepted') outcomes['Not Accepted']++;
        else outcomes.Pending++;
    });

    return [
      { name: 'Accepted', value: outcomes.Accepted, fill: 'hsl(var(--chart-1))' },
      { name: 'Not Accepted', value: outcomes['Not Accepted'], fill: 'hsl(var(--chart-3))' },
      { name: 'Pending', value: outcomes.Pending, fill: 'hsl(var(--chart-5))' },
    ];
  }, [interventions]);

  const isLoading = userLoading || interventionsLoading;

  return (
    <>
      <PageHeader title="Analytics" description="Detailed insights into your performance." />
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Performance Over Time</CardTitle>
            <CardDescription>Your intervention activity for the last 7 months.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? <div className="flex justify-center items-center h-[300px] w-full"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : <div className="h-[300px] w-full"><MonthlyActivityChart data={monthlyActivityData} /></div>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Intervention Outcomes</CardTitle>
            <CardDescription>A breakdown of all your intervention outcomes.</CardDescription>
          </CardHeader>
          <CardContent>
             {isLoading ? <div className="flex justify-center items-center h-[300px] w-full"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : <div className="h-[300px] w-full"><InterventionOutcomeChart data={interventionOutcomeData} /></div>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
