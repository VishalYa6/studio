import { Map } from 'lucide-react';

export function Header() {
  return (
    <header className="flex h-16 shrink-0 items-center border-b bg-card px-4 md:px-6 shadow-sm">
      <div className="flex items-center gap-3">
        <Map className="h-7 w-7 text-primary" />
        <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground font-headline">
          Eco Predict AI
        </h1>
      </div>
    </header>
  );
}
