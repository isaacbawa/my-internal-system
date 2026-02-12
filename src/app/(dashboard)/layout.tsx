import { MainNav } from '@/components/main-nav';
import { Logo } from '@/components/logo';
import { Separator } from '@/components/ui/separator';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen w-full grid-cols-[280px_1fr]">
      <div className="flex flex-col border-r bg-primary text-primary-foreground">
        <div className="flex h-16 items-center border-b border-white/10 px-6">
          <Logo />
        </div>
        <div className="flex-1 overflow-auto py-4">
          <nav className="grid items-start px-4 text-sm font-medium">
            <MainNav />
          </nav>
        </div>
      </div>
      <div className="flex flex-col">
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6 bg-background overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
