
'use client';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart, Loader2 } from 'lucide-react';
import { useUser } from '@/firebase';

export default function AdminAnalyticsPage() {
  const { user, loading: userLoading } = useUser();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      setIsAdmin(user.role === 'Administrator');
    }
  }, [user]);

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
      <PageHeader title="System Analytics" description="Detailed insights into system-wide performance." />
       <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed shadow-sm">
        <div className="flex flex-col items-center gap-2 text-center">
          <BarChart className="h-12 w-12 text-muted-foreground" />
          <h3 className="text-2xl font-bold tracking-tight">Analytics</h3>
          <p className="text-sm text-muted-foreground">
            This section is under construction.
          </p>
        </div>
      </div>
    </>
  );
}
