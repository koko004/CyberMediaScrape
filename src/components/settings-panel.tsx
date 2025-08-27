
import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';

export function SettingsPanel() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full hover:bg-primary/10 hover:text-primary transition-colors">
          <Settings className="h-5 w-5" />
          <span className="sr-only">Settings</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md bg-background/95 backdrop-blur-sm">
        <SheetHeader className="pb-4 text-left">
          <SheetTitle className="font-headline text-2xl text-primary">Configuration</SheetTitle>
          <SheetDescription>
            Adjust your scraping settings and authentication.
          </SheetDescription>
        </SheetHeader>
        <Separator className="bg-primary/20" />
        <div className="space-y-6 py-6">
          <div className="space-y-2">
            <h3 className="font-headline text-lg font-semibold">Authentication</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="api-key">Reddit API Key</Label>
                <Input id="api-key" placeholder="Enter your API key" type="password" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="api-secret">Reddit API Secret</Label>
                <Input id="api-secret" placeholder="Enter your API secret" type="password" />
              </div>
            </div>
          </div>
          <Separator className="bg-primary/20" />
          <div className="space-y-2">
            <h3 className="font-headline text-lg font-semibold">Application</h3>
            <div className="space-y-4">
               <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="auto-download" className="flex flex-col gap-1 cursor-pointer">
                    <span>Auto-start Download</span>
                    <span className="text-xs font-normal text-muted-foreground">Automatically start downloading on target entry.</span>
                </Label>
                <Switch id="auto-download" />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="safe-search" className="flex flex-col gap-1 cursor-pointer">
                    <span>Safe Search (NSFW)</span>
                     <span className="text-xs font-normal text-muted-foreground">Filter out not-safe-for-work content.</span>
                </Label>
                <Switch id="safe-search" defaultChecked/>
              </div>
               <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="download-zip" className="flex flex-col gap-1 cursor-pointer">
                    <span>Enable ZIP Download</span>
                     <span className="text-xs font-normal text-muted-foreground">Show button to download images as a ZIP file.</span>
                </Label>
                <Switch id="download-zip" defaultChecked/>
              </div>
               <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="download-local" className="flex flex-col gap-1 cursor-pointer">
                    <span>Enable Local Download</span>
                     <span className="text-xs font-normal text-muted-foreground">Show button to download all images locally.</span>
                </Label>
                <Switch id="download-local" defaultChecked/>
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
