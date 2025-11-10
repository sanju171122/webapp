
'use client';

import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, CheckCircle, Loader2, PlusCircle, Target } from 'lucide-react';
import Link from 'next/link';
import { MonthlyActivityChart } from '@/components/charts/monthly-activity-chart';
import { InterventionOutcomeChart } from '@/components/charts/intervention-outcome-chart';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import type { Intervention } from '@/lib/types';
import { subMonths, format } from 'date-fns';

export default function PharmacistDashboard() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();

  const { data: interventions, isLoading: interventionsLoading } = useCollection<Intervention>(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, 'interventions'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
  }, [user, firestore]);

  const monthlyActivityData = useMemo(() => {
    if (!interventions) return [];
    const now = new Date();
    const data: { [key: string]: { month: string; interventions: number; accepted: number } } = {};

    // Initialize the last 7 months
    for (let i = 6; i >= 0; i--) {
      const date = subMonths(now, i);
      const monthKey = format(date, 'yyyy-MM');
      const monthName = format(date, 'MMM');
      data[monthKey] = { month: monthName, interventions: 0, accepted: 0 };
    }

    // Populate data from interventions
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
      Pending: 0,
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

  const stats = useMemo(() => {
    const defaultStats = [
        { label: 'Total Interventions', value: '0', icon: Target },
        { label: 'Acceptance Rate', value: '0%', icon: CheckCircle },
        { label: 'High-Risk Interventions', value: '0', icon: AlertTriangle },
      ];

    if (!interventions) {
      return defaultStats;
    }

    const total = interventions.length;
    const accepted = interventions.filter(i => i.outcome === 'Accepted').length;
    const highRisk = interventions.filter(i => i.risk === 'High' || i.risk === 'Extreme').length;
    const acceptanceRate = total > 0 ? ((accepted / total) * 100).toFixed(1) : '0.0';

    return [
      {
        label: 'Total Interventions',
        value: total.toString(),
        icon: Target,
      },
      {
        label: 'Acceptance Rate',
        value: `${acceptanceRate}%`,
        icon: CheckCircle,
      },
      {
        label: 'High-Risk Interventions',
        value: highRisk.toString(),
        icon: AlertTriangle,
      },
    ];
  }, [interventions]);

  const isLoading = userLoading || interventionsLoading;

  return (
    <>
      <PageHeader title="Dashboard" description="Welcome back! Here's a summary of your activity.">
        <Link href="/pharmacist/interventions/new" passHref>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            New Intervention
          </Button>
        </Link>
      </PageHeader>

      <div className="grid gap-6">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
             {stats.map((stat) => (
                <Card key={stat.label}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
                        <stat.icon className="h-5 w-5 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    </CardContent>
                </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {stats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Performance Over Time</CardTitle>
              <CardDescription>Your intervention activity for the last 7 months.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? <div className="flex justify-center items-center h-[300px] w-full"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : <div className="h-[300px] w-full"><MonthlyActivityChart data={monthlyActivityData} /></div>}
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Intervention Outcomes</CardTitle>
              <CardDescription>A breakdown of all your intervention outcomes.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? <div className="flex justify-center items-center h-[300px] w-full"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : <div className="h-[300px] w-full"><InterventionOutcomeChart data={interventionOutcomeData} /></div>}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
