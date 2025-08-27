"use client"

import { Zap } from 'lucide-react';
import { SettingsPanel } from '@/components/settings-panel';

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-primary/10 bg-background/80 px-4 backdrop-blur-sm md:px-6">
      <div className="flex items-center gap-2">
        <Zap className="h-6 w-6 text-primary animate-pulse" />
        <h1 className="font-headline text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
          CyberScrape
        </h1>
      </div>
      <div className="ml-auto">
        <SettingsPanel />
      </div>
    </header>
  );
}
