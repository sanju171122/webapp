
'use client';

import { useMemo, useEffect, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Target, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { MonthlyActivityChart } from '@/components/charts/monthly-activity-chart';
import { InterventionOutcomeChart } from '@/components/charts/intervention-outcome-chart';
import { useFirestore, useCollection, useUser } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import type { Intervention, User } from '@/lib/types';
import { subMonths, startOfMonth, format } from 'date-fns';

export default function AdminDashboard() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      setIsAdmin(user.role === 'Administrator');
    }
  }, [user]);

  const { data: pharmacists, isLoading: pharmacistsLoading } = useCollection<User>(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'users'), where('role', '==', 'Pharmacist'));
  }, [firestore, isAdmin]);

  const { data: interventions, isLoading: interventionsLoading } = useCollection<Intervention>(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'interventions'), orderBy('createdAt', 'desc'));
  }, [firestore, isAdmin]);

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
  
  const stats = useMemo(() => {
    const defaultStats = [
      { label: 'Total Pharmacists', value: '0', icon: Users },
      { label: 'Total Interventions', value: '0', icon: Target },
      { label: 'System Acceptance Rate', value: '0%', icon: CheckCircle },
      { label: 'Total High-Risk', value: '0', icon: AlertTriangle },
    ];

    if (!pharmacists || !interventions) {
        return defaultStats;
    };
    
    const now = new Date();
    const startOfThisMonth = startOfMonth(now);

    const pharmacistsThisMonth = pharmacists.filter(p => p.createdAt && p.createdAt >= startOfThisMonth.getTime()).length;

    const totalInterventions = interventions.length;
    const interventionsThisMonth = interventions.filter(i => {
        if (!i.createdAt) return false;
        let date: Date;
         if (typeof i.createdAt === 'number') {
          date = new Date(i.createdAt);
        } else if (i.createdAt && 'toDate' in i.createdAt) {
          date = (i.createdAt as any).toDate();
        } else {
            return false;
        }
        return date.getTime() >= startOfThisMonth.getTime();
    });

    const totalLastMonth = interventions.filter(i => {
        if (!i.createdAt) return false;
        let date: Date;
         if (typeof i.createdAt === 'number') {
          date = new Date(i.createdAt);
        } else if (i.createdAt && 'toDate' in i.createdAt) {
          date = (i.createdAt as any).toDate();
        } else {
            return false;
        }
        return date < startOfThisMonth && date >= startOfMonth(subMonths(now, 1));
    }).length;
    
    const interventionsChange = totalLastMonth > 0 ? (((interventionsThisMonth.length - totalLastMonth) / totalLastMonth) * 100).toFixed(1) : "0";

    const acceptedInterventions = interventions.filter(i => i.outcome === 'Accepted').length;
    const acceptanceRate = totalInterventions > 0 ? (acceptedInterventions / totalInterventions * 100).toFixed(1) : "0";

    const highRiskInterventions = interventions.filter(i => i.risk === 'High' || i.risk === 'Extreme').length;
    
    return [
      {
        label: 'Total Pharmacists',
        value: pharmacists.length.toLocaleString(),
        change: `+${pharmacistsThisMonth} this month`,
        changeType: 'increase' as const,
        icon: Users,
      },
      {
        label: 'Total Interventions',
        value: totalInterventions.toLocaleString(),
        change: `${totalLastMonth > 0 && parseFloat(interventionsChange) > 0 ? '+' : ''}${interventionsChange}% vs last month`,
        changeType: parseFloat(interventionsChange) >= 0 ? 'increase' as const : 'decrease' as const,
        icon: Target,
      },
      {
        label: 'System Acceptance Rate',
        value: `${acceptanceRate}%`,
        icon: CheckCircle,
      },
      {
        label: 'Total High-Risk',
        value: highRiskInterventions.toLocaleString(),
        icon: AlertTriangle,
      },
    ];
  }, [pharmacists, interventions]);

  const isLoading = (userLoading || (isAdmin && (pharmacistsLoading || interventionsLoading)));

  if (userLoading) {
    return (
        <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    )
  }
  
  if (!isAdmin) {
    return (
        <>
            <PageHeader title="Access Denied" description="You do not have permission to view this page." />
            <Card>
                <CardContent className="pt-6">
                    <p>Please contact your system administrator if you believe this is an error.</p>
                </CardContent>
            </Card>
        </>
    )
  }

  return (
    <>
      <PageHeader title="Admin Dashboard" description="System-wide overview of all activity." />

      <div className="grid gap-6">
        {isLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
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
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                {stats.map((stat) => (
                    <StatCard key={stat.label} {...stat} />
                ))}
            </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>System-wide Activity</CardTitle>
              <CardDescription>Total intervention activity across all users.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? <div className="flex justify-center items-center h-[300px] w-full"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div> : <div className="h-[300px] w-full"><MonthlyActivityChart data={monthlyActivityData} /></div>}
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Overall Intervention Outcomes</CardTitle>
              <CardDescription>A breakdown of all intervention outcomes in the system.</CardDescription>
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
