
"use client"

import { useState, useEffect, useRef } from 'react';
import { Search, DownloadCloud, Loader, XCircle, FileArchive, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Image from 'next/image';
import { useToast } from "@/hooks/use-toast";

export function ScrapingDashboard() {
  const [target, setTarget] = useState('');
  const [isScraping, setIsScraping] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [statusText, setStatusText] = useState('Awaiting target...');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const cleanup = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return cleanup;
  }, []);

  const handleScrape = () => {
    if (!target) {
      toast({
        variant: "destructive",
        title: "Target Missing",
        description: "Please enter a subreddit or user to scrape.",
      })
      return;
    }
    if (isScraping) return;

    setIsScraping(true);
    setImages([]);
    setStatusText(`Initiating scrape on r/${target}...`);
    
    let count = 0;
    const maxImages = 24;
    intervalRef.current = setInterval(() => {
      // Use a unique query param to get different images
      const seed = Date.now() + count;
      setImages(prev => [...prev, `https://picsum.photos/400/300?random=${seed}`]);
      count++;
      setStatusText(`Downloading... ${count}/${maxImages} images found.`);
      if (count >= maxImages) {
        cleanup();
        setIsScraping(false);
        setStatusText(`Scrape complete. Found ${maxImages} images in r/${target}.`);
      }
    }, 300); // Fast-paced animation as requested
  };

  const stopScrape = () => {
    cleanup();
    setIsScraping(false);
    setStatusText(`Scrape stopped by user. Found ${images.length} images.`);
  }

  const handleDownloadZip = () => {
    toast({
      title: "Feature not implemented",
      description: "ZIP download functionality is coming soon!",
    });
  };

  const handleDownloadAll = () => {
     toast({
      title: "Feature not implemented",
      description: "Local download functionality is coming soon!",
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <Card className="border-primary/20 bg-card/50 shadow-lg shadow-primary/5">
        <div className="p-6">
          <div className="flex flex-col gap-4 md:flex-row">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Enter subreddit or user, e.g., 'cyberpunk'"
                className="pl-10 h-12 text-lg font-headline bg-input/50 focus:ring-accent"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScrape()}
                disabled={isScraping}
              />
            </div>
            {!isScraping ? (
              <Button size="lg" className="h-12 text-lg font-headline shadow-lg shadow-primary/20 hover:shadow-accent/30 transition-shadow" onClick={handleScrape}>
                <DownloadCloud className="mr-2 h-5 w-5" />
                Start Scraping
              </Button>
            ) : (
              <Button size="lg" variant="destructive" className="h-12 text-lg font-headline" onClick={stopScrape}>
                <XCircle className="mr-2 h-5 w-5" />
                Stop
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 text-muted-foreground">
          <div className="flex items-center gap-2">
            {isScraping && <Loader className="h-4 w-4 animate-spin text-primary" />}
            <p className="text-sm font-code">{statusText}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleDownloadZip} disabled={images.length === 0}>
              <FileArchive className="mr-2 h-4 w-4" />
              Download as ZIP
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownloadAll} disabled={images.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              Download All
            </Button>
          </div>
        </div>
        
        {images.length === 0 && !isScraping && (
           <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border/50 p-12 text-center">
             <div className="text-5xl mb-4 animate-pulse">👾</div>
             <h3 className="font-headline text-xl font-bold text-foreground">Image Feed</h3>
             <p className="text-muted-foreground">Downloaded images will appear here in real-time.</p>
           </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
          {images.map((src, index) => (
            <Card 
              key={src} 
              className="overflow-hidden group relative border-transparent hover:border-primary hover:shadow-lg hover:shadow-primary/20 transition-all duration-300 transform hover:-translate-y-1 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95"
              data-state="open"
            >
              <Image
                src={src}
                alt={`Scraped image ${index + 1}`}
                width={400}
                height={300}
                data-ai-hint="cyberpunk city"
                className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
