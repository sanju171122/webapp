
'use client';

import type { User } from '@/lib/types';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Logo } from './logo';
import { SidebarNav } from './sidebar-nav';
import { UserNav } from './user-nav';
import { Button } from './ui/button';
import { usePathname } from 'next/navigation';

export function AppShell({ user, children }: { user: User, children: React.ReactNode }) {
  const pathname = usePathname();

  // The sidebar will now be open by default on all pages.
  const defaultOpen = true;

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <Sidebar>
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2">
             <Logo className="h-10 w-10" />
             <span className="text-xl font-semibold">pharmaland</span>
          </div>
        </SidebarHeader>
        <SidebarContent>
            <SidebarNav role={user.role} />
        </SidebarContent>
        <SidebarFooter className='p-4'>
            {/* Can add elements here if needed */}
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
            <SidebarTrigger className="md:hidden" />
            <div className='flex-1' />
            <UserNav user={user} />
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
