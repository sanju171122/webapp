
'use client';

import { useMemo, useEffect, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, Trophy, UserCog } from 'lucide-react';
import { useCollection, useFirestore, useUser, errorEmitter, FirestorePermissionError } from '@/firebase';
import type { Intervention, User } from '@/lib/types';
import { collection, query, getDocs, where } from 'firebase/firestore';

export default function AdminLeaderboardPage() {
    const { user: currentUser, loading: userLoading } = useUser();
    const firestore = useFirestore();

    const [allUsers, setAllUsers] = useState<User[] | null>(null);
    const [allInterventions, setAllInterventions] = useState<Intervention[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!firestore || !currentUser) return;
        if (currentUser.role !== 'Administrator') {
            setIsLoading(false);
            return;
        }

        const fetchData = async () => {
            setIsLoading(true);
            try {
                const usersQuery = query(collection(firestore, 'users'));
                const usersSnapshot = await getDocs(usersQuery);
                const usersData = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
                setAllUsers(usersData);

                const interventionsQuery = query(collection(firestore, 'interventions'));
                const interventionsSnapshot = await getDocs(interventionsQuery);
                const interventionsData = interventionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Intervention));
                setAllInterventions(interventionsData);

            } catch (err: any) {
                console.error("Error fetching admin leaderboard data:", err);
                if (err.code === 'permission-denied') {
                    const permissionError = new FirestorePermissionError({
                        path: err.message.includes('users') ? 'users' : 'interventions',
                        operation: 'list',
                    });
                    errorEmitter.emit('permission-error', permissionError);
                }
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [firestore, currentUser]);

    const leaderboardData = useMemo(() => {
        if (!allUsers || !allInterventions) return [];

        const userStats = allUsers
            .map(user => {
                const userInterventions = allInterventions.filter(i => i.userId === user.userId);
                const total = userInterventions.length;
                if (total === 0) {
                    return null;
                }
                const accepted = userInterventions.filter(i => i.outcome === 'Accepted').length;
                const acceptanceRate = total > 0 ? (accepted / total) * 100 : 0;
                
                return {
                    userId: user.userId,
                    name: user.profile?.name || user.email,
                    photoURL: user.profile?.photoURL,
                    interventions: total,
                    acceptance: `${acceptanceRate.toFixed(1)}%`,
                };
            })
            .filter(Boolean) as { userId: string, name: string, photoURL: string | null, interventions: number, acceptance: string }[];

        return userStats.sort((a, b) => b.interventions - a.interventions)
            .map((stat, index) => ({ ...stat, rank: index + 1 }));

    }, [allUsers, allInterventions]);

    const currentUserRank = useMemo(() => {
        if (!currentUser || !leaderboardData) return null;
        return leaderboardData.find(d => d.userId === currentUser.uid);
    }, [currentUser, leaderboardData]);
    
    const finalIsLoading = userLoading || isLoading;
    
    return (
        <>
            <PageHeader title="Leaderboard" description="See how users rank across the system." />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>System-wide Rankings</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {finalIsLoading ? (
                            <div className="flex justify-center items-center h-64">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[80px]">Rank</TableHead>
                                    <TableHead>User</TableHead>
                                    <TableHead>Interventions</TableHead>
                                    <TableHead>Acceptance</TableHead>
                                </TableRow>
                                </TableHeader>
                                <TableBody>
                                {leaderboardData.map((user) => (
                                    <TableRow key={user.rank} className={user.userId === currentUser?.uid ? 'bg-accent' : ''}>
                                    <TableCell className="font-bold">
                                        <div className="flex items-center gap-2">
                                            {user.rank <= 3 && <Trophy className={`h-5 w-5 ${user.rank === 1 ? 'text-yellow-500' : user.rank === 2 ? 'text-gray-400' : 'text-yellow-700'}`} />}
                                            {user.rank}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                        <Avatar>
                                            <AvatarImage src={user.photoURL ?? `https://picsum.photos/seed/${user.name}/40/40`} />
                                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <span className="font-medium">
                                            {user.name}
                                        </span>
                                        </div>
                                    </TableCell>
                                    <TableCell>{user.interventions}</TableCell>
                                    <TableCell>{user.acceptance}</TableCell>
                                    </TableRow>
                                ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Your Position</CardTitle>
                        <CardDescription>Your current standing.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center gap-4 text-center h-[200px]">
                        {finalIsLoading ? (
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        ) : currentUserRank ? (
                             <>
                                <div className="relative">
                                    <Trophy className={`h-24 w-24 ${currentUserRank.rank === 1 ? 'text-yellow-500' : currentUserRank.rank === 2 ? 'text-gray-400' : 'text-yellow-700'}`} />
                                    <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-3xl font-bold text-white">{currentUserRank.rank}</span>
                                </div>
                                <p className="text-lg">You are ranked #{currentUserRank.rank} out of {leaderboardData.length} active users.</p>
                             </>
                        ) : (
                            <>
                                <UserCog className="h-16 w-16 text-muted-foreground" />
                                <p>You have not logged any interventions yet.</p>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
