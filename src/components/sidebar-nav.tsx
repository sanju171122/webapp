
'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  BarChart,
  History,
  LayoutDashboard,
  LucideIcon,
  Star,
  Users,
  Settings,
  Trophy,
  Database,
  User,
} from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const pharmacistNav: NavItem[] = [
  { href: '/pharmacist/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/pharmacist/interventions', label: 'Interventions', icon: History },
  { href: '/pharmacist/analytics', label: 'Analytics', icon: BarChart },
  { href: '/pharmacist/favorites', label: 'Favorites', icon: Star },
  { href: '/pharmacist/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/pharmacist/profile', label: 'Profile', icon: Settings },
];

const adminNav: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/users', label: 'User Management', icon: Users },
  { href: '/admin/reference-data', label: 'Reference Data', icon: Database },
  { href: '/admin/interventions', label: 'All Interventions', icon: History },
  { href: '/admin/my-interventions', label: 'My Interventions', icon: User },
  { href: '/admin/analytics', label: 'System Analytics', icon: BarChart },
  { href: '/admin/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/admin/favorites', label: 'My Favorites', icon: Star },
  { href: '/admin/profile', label: 'My Profile', icon: Settings },
];

type Role = 'Pharmacist' | 'Administrator';

export function SidebarNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const navItems = role === 'Administrator' ? adminNav : pharmacistNav;

  return (
    <SidebarMenu>
      {navItems.map((item) => (
        <SidebarMenuItem key={item.href}>
          <Link href={item.href} passHref>
            <SidebarMenuButton
              asChild
              isActive={pathname.startsWith(item.href)}
              tooltip={item.label}
            >
              <span>
                <item.icon />
                <span>{item.label}</span>
              </span>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
