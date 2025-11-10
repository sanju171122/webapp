
'use client';

import { useEffect, useState, useMemo } from 'react';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import type { Intervention, Medication, User as AppUser } from '@/lib/types';
import { format } from 'date-fns';

const RiskBadge = ({ risk }: { risk: Intervention['risk'] }) => {
  const variant: 'destructive' | 'secondary' | 'default' = risk === 'High' || risk === 'Extreme' ? 'destructive' : risk === 'Moderate' ? 'secondary' : 'default';
  return <Badge variant={variant}>{risk}</Badge>;
}

const OutcomeBadge = ({ outcome }: { outcome: Intervention['outcome'] }) => {
    const variant: 'default' | 'outline' | 'secondary' = outcome === 'Accepted' ? 'default' : outcome === 'Not Accepted' ? 'outline' : 'secondary';
    return <Badge variant={variant}>{outcome}</Badge>;
}

export default function AdminInterventionsPage() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      setIsAdmin(user.role === 'Administrator');
    }
  }, [user]);

  const interventionsQuery = useMemo(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'interventions'), orderBy('createdAt', 'desc'));
  }, [firestore, isAdmin]);

  const { data: interventions, isLoading: interventionsLoading } = useCollection<Intervention>(() => interventionsQuery, [interventionsQuery]);
  
  const { data: medications, isLoading: medicationsLoading } = useCollection<Medication>(() => {
      if (!firestore) return null; // All users can read medications
      return collection(firestore, 'medications');
  }, [firestore]);

  const { data: users, isLoading: usersLoading } = useCollection<AppUser>(() => {
    if (!firestore || !isAdmin) return null;
    return collection(firestore, 'users');
  }, [firestore, isAdmin]);

  const getMedicationNames = (medicationIds: string[] = []) => {
      if (!medications || medicationIds.length === 0) return 'N/A';
      return medicationIds.map(id => medications.find(m => m.id === id)?.name || 'Unknown').join(', ');
  }

  const getUserName = (userId: string) => {
    if (!users) return 'Loading...';
    return users.find(u => u.userId === userId)?.profile?.name || userId;
  }
  
  const formatDate = (timestamp: unknown) => {
    if (!timestamp) return 'N/A';
    
    let date: Date | null = null;
    if (typeof timestamp === 'number') {
      date = new Date(timestamp);
    } else if (typeof timestamp === 'object' && timestamp && 'toDate' in timestamp) {
      date = (timestamp as any).toDate();
    }
    
    if (date && !isNaN(date.getTime())) {
      try {
        return format(date, 'PP');
      } catch (e) {
        return 'Invalid Date';
      }
    }
    return 'Invalid Date';
  };

  const isLoading = userLoading || (isAdmin && (interventionsLoading || usersLoading)) || medicationsLoading;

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
      <PageHeader title="All Interventions" description="A log of all clinical interventions across the system." />
      <Card>
        <CardHeader>
          <CardTitle>System-wide Intervention History</CardTitle>
          <CardDescription>A list of all interventions logged by all pharmacists.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : !interventions || interventions.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm h-64">
                <div className="flex flex-col items-center gap-2 text-center">
                    <AlertTriangle className="h-12 w-12 text-muted-foreground" />
                    <h3 className="text-2xl font-bold tracking-tight">No interventions yet</h3>
                    <p className="text-sm text-muted-foreground">
                        No interventions have been logged in the system.
                    </p>
                </div>
            </div>
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Pharmacist</TableHead>
                <TableHead>Problem</TableHead>
                <TableHead>Medication(s)</TableHead>
                <TableHead>Risk Level</TableHead>
                <TableHead>Outcome</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {interventions.map((intervention) => (
                <TableRow key={intervention.id}>
                  <TableCell>{formatDate(intervention.createdAt)}</TableCell>
                  <TableCell>{getUserName(intervention.userId)}</TableCell>
                  <TableCell className="max-w-[250px] truncate">{intervention.problem || 'N/A'}</TableCell>
                  <TableCell>{getMedicationNames(intervention.medicationIds)}</TableCell>
                  <TableCell>
                    <RiskBadge risk={intervention.risk} />
                  </TableCell>
                  <TableCell>
                    <OutcomeBadge outcome={intervention.outcome} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
