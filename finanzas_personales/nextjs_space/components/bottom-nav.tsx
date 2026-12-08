'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowRightLeft, BarChart3, TrendingUp, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/', label: 'Movimientos', icon: ArrowRightLeft },
  { href: '/resumen', label: 'Resumen', icon: BarChart3 },
  { href: '/proyeccion', label: 'Proyección', icon: TrendingUp },
  { href: '/configuracion', label: 'Config', icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile bottom bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-card/95 backdrop-blur-md border-t border-border">
        <div className="flex items-center justify-around h-16 px-2">
          {navItems?.map((item: any) => {
            const isActive = item?.href === '/' ? pathname === '/' : pathname?.startsWith(item?.href);
            return (
              <Link
                key={item?.href}
                href={item?.href ?? '/'}
                className={cn(
                  'flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all duration-fast min-w-[60px]',
                  isActive
                    ? 'text-primary bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <item.icon className="w-5 h-5" />
                <span className="text-[10px] font-medium leading-tight">{item?.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Desktop top bar */}
      <nav className="hidden md:block fixed top-0 left-0 right-0 z-50 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="max-w-5xl mx-auto flex items-center h-14 px-6 gap-1">
          <Link href="/" className="font-display font-bold text-lg text-primary mr-6 tracking-tight">Mis Finanzas</Link>
          {navItems?.map((item: any) => {
            const isActive = item?.href === '/' ? pathname === '/' : pathname?.startsWith(item?.href);
            return (
              <Link
                key={item?.href}
                href={item?.href ?? '/'}
                className={cn(
                  'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-fast',
                  isActive
                    ? 'text-primary bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                )}
              >
                <item.icon className="w-4 h-4" />
                {item?.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
