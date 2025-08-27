import { Header } from '@/components/header';
import { Settings } from '@/components/settings-panel';

export default function SettingsPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <Settings />
      </main>
    </div>
  );
}
