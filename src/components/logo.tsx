import { MonitorDot } from 'lucide-react';

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <MonitorDot className="h-8 w-8 text-primary-foreground" />
      <h1 className="text-xl font-bold tracking-tighter text-primary-foreground">
        NewsDesk
      </h1>
    </div>
  );
}
