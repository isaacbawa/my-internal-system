'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Film, Database, Radar } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

const navLinks = [
  { href: '/teleprompter', label: 'Teleprompter', icon: Film },
  { href: '/research', label: 'Research', icon: Database },
  { href: '/monitor', label: 'Monitor', icon: Radar },
];

interface NavLinkProps {
  href: string;
  label: string;
  icon: LucideIcon;
}

function NavLink({ href, label, icon: Icon }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname.startsWith(href);

  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-primary-foreground/70 transition-all hover:text-primary-foreground hover:bg-white/10',
        isActive && 'bg-white/20 text-primary-foreground font-semibold'
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </Link>
  );
}

export function MainNav() {
  return (
    <nav className="flex flex-col gap-2">
      {navLinks.map((link) => (
        <NavLink key={link.href} {...link} />
      ))}
    </nav>
  );
}
