'use client';

import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, PlusCircle, Star } from 'lucide-react';
import { useCollection, useFirestore, useUser } from '@/firebase';
import type { Favorite, InterventionType } from '@/lib/types';
import { collection, query, where } from 'firebase/firestore';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useRouter } from 'next/navigation';

export default function AdminFavoritesPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  const { data: favorites, isLoading } = useCollection<Favorite>(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, 'favorites'), where('userId', '==', user.uid));
  }, [user, firestore]);

  const { data: interventionTypes, isLoading: typesLoading } = useCollection<InterventionType>(
    () => (firestore ? collection(firestore, 'intervention_types') : null),
    [firestore]
  );
  
  const getTypeName = (typeId: string) => {
    return interventionTypes?.find(t => t.id === typeId)?.name || typeId;
  }

  const handleUseTemplate = (fav: Favorite) => {
    const params = new URLSearchParams();
    params.set('typeId', fav.typeId);
    if (fav.defaults.risk) {
      params.set('risk', fav.defaults.risk);
    }
    if (fav.defaults.skills && fav.defaults.skills.length > 0) {
      params.set('skills', fav.defaults.skills.join(','));
    }
    router.push(`/pharmacist/interventions/new?${params.toString()}`);
  }

  return (
    <>
      <PageHeader title="My Favorites" description="Manage your personal favorite intervention templates for quick use.">
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          New Favorite
        </Button>
      </PageHeader>
      <Card>
        <CardHeader>
          <CardTitle>Favorite Templates</CardTitle>
          <CardDescription>Your saved templates for common interventions.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading || typesLoading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : !favorites || favorites.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm h-64">
              <div className="flex flex-col items-center gap-2 text-center">
                <Star className="h-12 w-12 text-muted-foreground" />
                <h3 className="text-2xl font-bold tracking-tight">No favorites yet</h3>
                <p className="text-sm text-muted-foreground">
                  As an admin, you can also create favorites to speed up your own intervention logging.
                </p>
              </div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Template Name</TableHead>
                  <TableHead>Intervention Type</TableHead>
                  <TableHead>Default Risk</TableHead>
                  <TableHead>Default Skills</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {favorites.map((fav) => (
                  <TableRow key={fav.id}>
                    <TableCell className="font-medium">{fav.name}</TableCell>
                    <TableCell>{getTypeName(fav.typeId)}</TableCell>
                    <TableCell>{fav.defaults.risk}</TableCell>
                    <TableCell>{fav.defaults.skills.join(', ')}</TableCell>
                    <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => handleUseTemplate(fav)}>Use</Button>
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
