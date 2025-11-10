
'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader2, Users } from 'lucide-react';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy, doc, updateDoc } from 'firebase/firestore';
import type { User as AppUser } from '@/lib/types';
import { format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';

export default function UserManagementPage() {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      setIsAdmin(user.role === 'Administrator');
    }
  }, [user]);

  const { data: users, isLoading: usersLoading } = useCollection<AppUser>(() => {
    if (!firestore || !isAdmin) return null;
    return query(collection(firestore, 'users'), orderBy('createdAt', 'desc'));
  }, [firestore, isAdmin]);

  const handleStatusChange = async (userId: string, currentStatus: boolean) => {
    if (!firestore) return;
    const userDocRef = doc(firestore, 'users', userId);
    try {
      await updateDoc(userDocRef, { active: !currentStatus });
      toast({
        title: 'Success',
        description: `User has been ${!currentStatus ? 'activated' : 'deactivated'}.`,
      });
    } catch (error) {
      console.error('Failed to update user status:', error);
      toast({
        title: 'Error',
        description: 'Failed to update user status. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();
  };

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
  
  const isLoading = userLoading || (isAdmin && usersLoading);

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
      <PageHeader title="User Management" description="Manage all users in the system." />
      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>A list of all users in the pharmaland system.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : !users || users.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm h-64">
                <div className="flex flex-col items-center gap-2 text-center">
                    <Users className="h-12 w-12 text-muted-foreground" />
                    <h3 className="text-2xl font-bold tracking-tight">No Users Found</h3>
                    <p className="text-sm text-muted-foreground">
                        There are no users in the system yet.
                    </p>
                </div>
            </div>
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Date Joined</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                        <Avatar>
                            <AvatarImage src={u.profile?.photoURL ?? ''} alt={u.profile?.name ?? ''} />
                            <AvatarFallback>{getInitials(u.profile?.name)}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{u.profile?.name || 'N/A'}</span>
                    </div>
                  </TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <Badge variant={u.role === 'Administrator' ? 'destructive' : 'secondary'}>{u.role}</Badge>
                  </TableCell>
                  <TableCell>{formatDate(u.createdAt)}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={u.active ? 'default' : 'outline'}>{u.active ? 'Active' : 'Inactive'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Switch
                        checked={u.active}
                        onCheckedChange={() => handleStatusChange(u.id, u.active || false)}
                        aria-label="Toggle user status"
                        disabled={u.id === user?.id}
                    />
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
