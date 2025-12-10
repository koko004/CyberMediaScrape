"use client"

import { useState, useEffect, useRef } from 'react';
import { Search, DownloadCloud, Loader, XCircle, FileArchive, Download } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Image from 'next/image';
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from '@/components/ui/skeleton';

export function ScrapingDashboard() {
  const [target, setTarget] = useState('');
  const [searchType, setSearchType] = useState('subreddit');
  const [isSearching, setIsSearching] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [statusText, setStatusText] = useState('Awaiting target...');
  const [showDialog, setShowDialog] = useState(false); // State to control dialog visibility
  const [selectedImageSrc, setSelectedImageSrc] = useState(''); // State to store selected image src (original URL)
  const [currentImageIndex, setCurrentImageIndex] = useState(-1); // State to store the index of the current image
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!showDialog) return; // Only navigate if dialog is open

      if (event.key === 'ArrowLeft') {
        handlePreviousImage();
      } else if (event.key === 'ArrowRight') {
        handleNextImage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showDialog, currentImageIndex, images.length]); // Dependencies

  const handlePreviousImage = () => {
    if (currentImageIndex > 0) {
      const newIndex = currentImageIndex - 1;
      setCurrentImageIndex(newIndex);
      setSelectedImageSrc(extractOriginalImageUrl(images[newIndex]));
    }
  };

  const handleNextImage = () => {
    if (currentImageIndex < images.length - 1) {
      const newIndex = currentImageIndex + 1;
      setCurrentImageIndex(newIndex);
      setSelectedImageSrc(extractOriginalImageUrl(images[newIndex]));
    }
  };

  const handleSearch = async () => {
    if (!target) {
      toast({
        variant: "destructive",
        title: "Target Missing",
        description: "Please enter a subreddit or user to search.",
      });
      return;
    }
    if (isSearching) return;

    setIsSearching(true);
    setImages([]);
    
    setStatusText(`Searching for "${target}"... This may take a moment for new sources.`);

    try {
      const response = await fetch(`/api/search?target=${target}&type=${searchType}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || 'Failed to fetch images.');
      }

      const data = await response.json();
      
      if (data.images.length === 0) {
        setStatusText(`No images found for "${target}".`);
        toast({
          title: "Search Complete",
          description: `No images were found for "${target}".`,
        });
      } else {
        setImages(data.images.map((image: any) => image.image_url));
        setStatusText(`Search complete. Found ${data.images.length} images for "${target}".`);
        toast({
          title: "Search Successful",
          description: `Found ${data.images.length} images.`,
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      setStatusText(`Error: ${errorMessage}`);
      toast({
        variant: "destructive",
        title: "Search Failed",
        description: errorMessage,
      });
    } finally {
      setIsSearching(false);
    }
  };

  const stopSearch = () => {
    setIsSearching(false);
    setStatusText('Search process was cancelled by user.');
     toast({
      title: "Cancelled",
      description: "The search process was cancelled.",
    });
  };

  const extractOriginalImageUrl = (proxiedUrl: string): string => {
    try {
      const urlObj = new URL(proxiedUrl, window.location.origin);
      const originalUrl = urlObj.searchParams.get('imageUrl');
      if (originalUrl) {
        return decodeURIComponent(originalUrl);
      }
    } catch (e) {
      console.error("Error extracting original image URL:", e);
    }
    return proxiedUrl; // Fallback to proxiedUrl if extraction fails
  };

  const handleDownloadSingle = async (originalImageUrl: string) => {
    toast({
      title: "Preparing download...",
      description: "Your download will begin shortly.",
    });

    try {
      const filename = originalImageUrl.split('/').pop() || 'image.jpg';
      const downloadProxyUrl = `/api/download-proxy?imageUrl=${encodeURIComponent(originalImageUrl)}&filename=${encodeURIComponent(filename)}`;

      const link = document.createElement('a');
      link.href = downloadProxyUrl;
      link.download = filename; // Will be overridden by Content-Disposition header in the proxy
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Download Successful",
        description: "The image has been downloaded.",
      });
    } catch (error) {
      console.error(`Failed to download ${originalImageUrl}:`, error);
      toast({
        variant: "destructive",
        title: "Download Failed",
        description: `Could not download image.`,
      });
    }
  };

  const handleDownloadZip = async () => {
    if (images.length === 0) {
      toast({
        variant: "destructive",
        title: "No Images",
        description: "There are no images to download.",
      });
      return;
    }

    toast({
      title: "Zipping files...",
      description: "Please wait while we prepare your download.",
    });

    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();

    try {
      await Promise.all(images.map(async (originalImageUrl, index) => {
        const filename = originalImageUrl.split('/').pop() || `image_${index}`;
        // Construct the proxy URL for fetching image content
        const fetchProxyUrl = `/api/download-proxy?imageUrl=${encodeURIComponent(originalImageUrl)}&filename=${encodeURIComponent(filename)}`;

        const response = await fetch(fetchProxyUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch image for ZIP from proxy: ${response.statusText}`);
        }
        const blob = await response.blob();
        zip.file(filename, blob);
      }));

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(zipBlob);
      link.download = `${target || 'scraped'}_images.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);

      toast({
        title: "Download Ready",
        description: "Your ZIP file has been downloaded.",
      });
    } catch (error) {
      console.error("Failed to create ZIP:", error);
      toast({
        variant: "destructive",
        title: "ZIP Creation Failed",
        description: "Could not create the ZIP file.",
      });
    }
  };

  const handleDownloadAll = async () => {
    if (images.length === 0) {
      toast({
        variant: "destructive",
        title: "No Images",
        description: "There are no images to download.",
      });
      return;
    }

    toast({
      title: "Preparing downloads...",
      description: "Your downloads will begin shortly.",
    });

    for (const originalImageUrl of images) {
      try {
        const filename = originalImageUrl.split('/').pop() || 'image.jpg';
        const downloadProxyUrl = `/api/download-proxy?imageUrl=${encodeURIComponent(originalImageUrl)}&filename=${encodeURIComponent(filename)}`;

        const link = document.createElement('a');
        link.href = downloadProxyUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Failed to download ${originalImageUrl}:`, error);
        toast({
          variant: "destructive",
          title: "Download Failed",
          description: `Could not download image: ${originalImageUrl}`,
        });
      }
    }

    toast({
      title: "All downloads initiated",
      description: "Check your browser's download manager.",
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <Card className="border-primary/20 bg-card/50 shadow-lg shadow-primary/5">
        <div className="p-6">
          <div className="flex flex-col gap-4 md:flex-row">
            <Select value={searchType} onValueChange={setSearchType}>
              <SelectTrigger className="w-[120px] h-12 text-lg font-headline bg-input/50 focus:ring-accent">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="subreddit">Subreddit</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Enter target..."
                className="pl-10 h-12 text-lg font-headline bg-input/50 focus:ring-accent"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                disabled={isSearching}
              />
            </div>
            {!isSearching ? (
              <Button size="lg" className="h-12 text-lg font-headline shadow-lg shadow-primary/20 hover:shadow-accent/30 transition-shadow" onClick={handleSearch}>
                <Search className="mr-2 h-5 w-5" />
                Search
              </Button>
            ) : (
              <Button size="lg" variant="destructive" className="h-12 text-lg font-headline" onClick={stopSearch}>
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
            {isSearching && <Loader className="h-4 w-4 animate-spin text-primary" />}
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
        
        {isSearching && images.length === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, index) => (
              <Skeleton key={index} className="aspect-[4/3] w-full" />
            ))}
          </div>
        )}

        {images.length === 0 && !isSearching && (
           <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border/50 p-12 text-center">
             <div className="text-5xl mb-4 animate-pulse">👾</div>
             <h3 className="font-headline text-xl font-bold text-foreground">Image Feed</h3>
             <p className="text-muted-foreground">Searched images will appear here.</p>
           </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
          {images.map((src, index) => (
            <Card 
              key={index} 
              className="overflow-hidden group relative border-transparent hover:border-primary hover:shadow-lg hover:shadow-primary/20 transition-all duration-300 transform hover:-translate-y-1 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95"
              data-state="open"
              onClick={() => {
                setSelectedImageSrc(extractOriginalImageUrl(src));
                setCurrentImageIndex(index); // Set the index here
                setShowDialog(true);
              }}
            >
              {src && src.trim() !== '' && (
                <Image
                  src={`/api/image-proxy?imageUrl=${encodeURIComponent(src)}`}
                  alt={`Scraped image ${index + 1}`}
                  width={400}
                  height={300}
                  data-ai-hint="cyberpunk city"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              )}
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[900px] w-full p-0">
          <DialogHeader className="p-4">
            <DialogTitle>View Image</DialogTitle>
            <DialogDescription>
              Original source: {selectedImageSrc.split('?')[0] || 'N/A'}
            </DialogDescription>
          </DialogHeader>
          <div className="relative w-full max-h-[70vh] bg-gray-100 flex items-center justify-center">
            {selectedImageSrc && (
              <img
                src={`/api/image-proxy?imageUrl=${encodeURIComponent(selectedImageSrc)}`}
                alt="Selected image"
                style={{ objectFit: 'contain', maxWidth: '100%', maxHeight: '100%', display: 'block', margin: 'auto' }}
              />
            )}
          </div>
          <div className="flex justify-between p-4">
            <Button onClick={handlePreviousImage} disabled={currentImageIndex <= 0}>Previous</Button>
            <Button onClick={handleNextImage} disabled={currentImageIndex >= images.length - 1}>Next</Button>
            <Button onClick={() => handleDownloadSingle(selectedImageSrc)}>
              <Download className="mr-2 h-4 w-4" /> Download Image
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}