
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';

export default function HomePage() {
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (loading) {
      return; // Wait until loading is finished
    }

    if (!user) {
      router.replace('/login');
      return;
    }

    // If we have a user, redirect based on their role and profile status.
    if (user.role === 'Administrator') {
      router.replace('/admin/dashboard');
    } else if (user.role === 'Pharmacist') {
      if (user.profileComplete) {
        router.replace('/pharmacist/dashboard');
      } else {
        router.replace('/pharmacist/profile');
      }
    } else {
      // Fallback for any other case (e.g., unrecognized role)
      router.replace('/login');
    }
  }, [user, loading, router]);

  // Display a loader while the auth state is resolving and redirection is in progress.
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
    </div>
  );
}

    