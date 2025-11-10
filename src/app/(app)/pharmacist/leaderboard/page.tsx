
'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Trophy } from 'lucide-react';
import { useFirestore, useUser, errorEmitter, FirestorePermissionError } from '@/firebase';
import type { Intervention } from '@/lib/types';
import { collection, query, getDocs } from 'firebase/firestore';

export default function LeaderboardPage() {
    const { user: currentUser, loading: userLoading } = useUser();
    const firestore = useFirestore();
    const [currentUserRank, setCurrentUserRank] = useState<number | null>(null);
    const [totalPharmacists, setTotalPharmacists] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            if (!firestore || !currentUser) return;

            setIsLoading(true);
            
            try {
                // 1. Get all interventions - this is allowed by security rules
                const interventionsQuery = query(collection(firestore, 'interventions'));
                const interventionsSnapshot = await getDocs(interventionsQuery);
                const interventions = interventionsSnapshot.docs.map(doc => doc.data()) as Intervention[];

                // 2. Compute intervention counts for each user
                const interventionCounts: { [userId: string]: number } = {};
                interventions.forEach(intervention => {
                    interventionCounts[intervention.userId] = (interventionCounts[intervention.userId] || 0) + 1;
                });
                
                // 3. Create a list of users with their counts
                const pharmacistStats = Object.keys(interventionCounts).map(userId => ({
                    userId,
                    interventions: interventionCounts[userId],
                }));

                // 4. Sort and rank
                const rankedData = pharmacistStats
                    .sort((a, b) => b.interventions - a.interventions)
                    .map((stat, index) => ({ ...stat, rank: index + 1 }));

                // 5. Find the current user's rank
                const userRankData = rankedData.find(d => d.userId === currentUser.uid);

                setCurrentUserRank(userRankData?.rank || null);
                setTotalPharmacists(rankedData.length);

            } catch (err: any) {
                if (err.code === 'permission-denied') {
                    const permissionError = new FirestorePermissionError({
                        path: 'interventions', // Path that failed
                        operation: 'list',
                    });
                    errorEmitter.emit('permission-error', permissionError);
                } else {
                    console.error("An unexpected error occurred in LeaderboardPage: ", err);
                }
            } finally {
                setIsLoading(false);
            }
        };

        if (currentUser) {
            fetchData();
        }
    }, [firestore, currentUser]);

    const finalIsLoading = userLoading || isLoading;
    
    return (
        <>
            <PageHeader title="Leaderboard" description="See how you rank among your peers." />
            <div className="flex justify-center">
                <Card className="w-full max-w-md">
                    <CardHeader className="items-center text-center">
                        <CardTitle>Your Position</CardTitle>
                        <CardDescription>Your current standing.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center gap-4 text-center p-8">
                        {finalIsLoading ? (
                            <Loader2 className="h-12 w-12 animate-spin text-primary" />
                        ) : currentUserRank && totalPharmacists ? (
                             <>
                                <div className="relative">
                                    <Trophy 
                                        className={`
                                            h-32 w-32 
                                            ${currentUserRank === 1 ? 'text-yellow-500' : currentUserRank === 2 ? 'text-gray-400' : currentUserRank === 3 ? 'text-yellow-700' : 'text-muted-foreground'}
                                        `} 
                                    />
                                    <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-4xl font-bold text-white drop-shadow-sm">{currentUserRank}</span>
                                </div>
                                <p className="text-xl font-medium">You are ranked #{currentUserRank} out of {totalPharmacists} active users.</p>
                             </>
                        ) : (
                            <div className="flex flex-col items-center gap-4">
                                <Trophy className="h-32 w-32 text-muted-foreground/50" />
                                <p className="text-lg text-muted-foreground">Log your first intervention to get on the leaderboard!</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
