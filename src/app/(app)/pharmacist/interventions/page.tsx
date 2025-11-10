
'use client';

import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, PlusCircle, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import type { Intervention, Medication } from '@/lib/types';
import { format } from 'date-fns';
import { useMemo } from 'react';

const RiskBadge = ({ risk }: { risk: Intervention['risk'] }) => {
  const variant: 'destructive' | 'secondary' | 'default' = risk === 'High' || risk === 'Extreme' ? 'destructive' : risk === 'Moderate' ? 'secondary' : 'default';
  const text = risk;
  return <Badge variant={variant}>{text}</Badge>;
}

const OutcomeBadge = ({ outcome }: { outcome: Intervention['outcome'] }) => {
    const variant: 'default' | 'outline' | 'secondary' = outcome === 'Accepted' ? 'default' : outcome === 'Not Accepted' ? 'outline' : 'secondary';
    return <Badge variant={variant}>{outcome}</Badge>;
}

export default function InterventionsPage() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();

  const interventionsQuery = useMemo(() => {
    if (!user || !firestore) return null;
    return query(
      collection(firestore, 'interventions'), 
      where('userId', '==', user.uid), 
      limit(12)
    );
  }, [user, firestore]);

  const { data: interventions, isLoading: interventionsLoading } = useCollection<Intervention>(() => interventionsQuery, [interventionsQuery]);
  
  const { data: medications, isLoading: medicationsLoading } = useCollection<Medication>(() => {
      if (!firestore) return null;
      return collection(firestore, 'medications');
  }, [firestore]);

  const getMedicationNames = (medicationIds: string[] = []) => {
      if (!medications || medicationIds.length === 0) return 'N/A';
      return medicationIds.map(id => medications.find(m => m.id === id)?.genericName || 'Unknown').join(', ');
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

  const isLoading = userLoading || interventionsLoading || medicationsLoading;

  return (
    <>
      <PageHeader title="Interventions" description="A log of all your clinical interventions.">
        <Link href="/pharmacist/interventions/new" passHref>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            New Intervention
          </Button>
        </Link>
      </PageHeader>
      <Card>
        <CardHeader>
          <CardTitle>Intervention History</CardTitle>
          <CardDescription>A list of all interventions you have logged.</CardDescription>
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
                        Click "New Intervention" to log your first one.
                    </p>
                </div>
            </div>
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Problem</TableHead>
                <TableHead>Medication(s)</TableHead>
                <TableHead>Risk Level</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {interventions.map((intervention) => (
                <TableRow key={intervention.id}>
                  <TableCell>{formatDate(intervention.createdAt)}</TableCell>
                  <TableCell className="max-w-[300px] truncate">{intervention.problem || 'N/A'}</TableCell>
                  <TableCell>{getMedicationNames(intervention.medicationIds)}</TableCell>
                  <TableCell>
                    <RiskBadge risk={intervention.risk} />
                  </TableCell>
                  <TableCell>
                    <OutcomeBadge outcome={intervention.outcome} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">
                      View
                    </Button>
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
