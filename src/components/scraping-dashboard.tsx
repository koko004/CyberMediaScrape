"use client"

import { useState, useEffect } from 'react';
import { Search, Loader, XCircle, FileArchive, Download } from 'lucide-react';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from '@/components/ui/skeleton';

// Define the type for an image object
interface Image {
  id: number;
  source_name: string;
  source_type: string;
  image_url: string;
  post_url: string;
  created_at: string;
}

export function ScrapingDashboard() {
  const [target, setTarget] = useState('');
  const [searchType, setSearchType] = useState('subreddit');
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [images, setImages] = useState<Image[]>([]);
  const [totalImages, setTotalImages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [statusText, setStatusText] = useState('Awaiting target...');
  const [showDialog, setShowDialog] = useState(false);
  const [selectedImageSrc, setSelectedImageSrc] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(-1);
  const [showDownloadAllConfirmation, setShowDownloadAllConfirmation] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!showDialog) return;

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
  }, [showDialog, currentImageIndex, images.length]);

  const handlePreviousImage = () => {
    if (currentImageIndex > 0) {
      const newIndex = currentImageIndex - 1;
      setCurrentImageIndex(newIndex);
      setSelectedImageSrc(images[newIndex].image_url);
    }
  };

  const handleNextImage = () => {
    if (currentImageIndex < images.length - 1) {
      const newIndex = currentImageIndex + 1;
      setCurrentImageIndex(newIndex);
      setSelectedImageSrc(images[newIndex].image_url);
    }
  };
  
  const fetchImages = async (page: number) => {
    if (!target) return;
    
    const url = `/api/search?target=${encodeURIComponent(target)}&type=${searchType}&page=${page}`;
    const response = await fetch(url);

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.details || 'Failed to fetch images.');
    }
    return response.json();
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
    setCurrentPage(1);
    setTotalImages(0);
    setStatusText(`Searching for "${target}"... This may take a moment for new sources.`);

    try {
      const data = await fetchImages(1);
      
      if (data.images.length === 0) {
        setStatusText(`No images found for "${target}".`);
        toast({
          title: "Search Complete",
          description: `No images were found for "${target}".`,
        });
      } else {
        setImages(data.images);
        setTotalImages(data.total);
        setCurrentPage(data.currentPage);
        setStatusText(`Search complete. Found ${data.total} images for "${target}". Displaying ${data.images.length}.`);
        toast({
          title: "Search Successful",
          description: `Found ${data.total} images.`,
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

  const handleLoadMore = async () => {
    if (isLoadingMore || images.length >= totalImages) return;

    setIsLoadingMore(true);
    const nextPage = currentPage + 1;
    setStatusText('Loading more images...');

    try {
      const data = await fetchImages(nextPage);
      setImages(prevImages => [...prevImages, ...data.images]);
      setCurrentPage(data.currentPage);
       setStatusText(`Search complete. Found ${data.total} images for "${target}". Displaying ${images.length + data.images.length}.`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      setStatusText(`Error: ${errorMessage}`);
      toast({
        variant: "destructive",
        title: "Failed to load more",
        description: errorMessage,
      });
    } finally {
      setIsLoadingMore(false);
    }
  };

  const stopSearch = () => {
    setIsSearching(false);
    setIsLoadingMore(false);
    setStatusText('Search process was cancelled by user.');
     toast({
      title: "Cancelled",
      description: "The search process was cancelled.",
    });
  };

  const handleDownloadSingle = async (originalImageUrl: string) => {
    toast({
      title: "Preparing download...",
      description: "Your download will begin shortly.",
    });

    try {
      const filename = originalImageUrl.split('/').pop()?.split('?')[0] || 'image.jpg';
      const downloadProxyUrl = `/api/download-proxy?imageUrl=${encodeURIComponent(originalImageUrl)}&filename=${encodeURIComponent(filename)}`;

      const link = document.createElement('a');
      link.href = downloadProxyUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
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
      toast({ variant: "destructive", title: "No Images", description: "There are no images to download." });
      return;
    }

    toast({ title: "Zipping files...", description: "Please wait while we prepare your download." });
    
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();

    try {
      await Promise.all(images.map(async (image, index) => {
        const originalImageUrl = image.image_url;
        const filename = originalImageUrl.split('/').pop()?.split('?')[0] || `image_${index}.jpg`;
        const fetchProxyUrl = `/api/download-proxy?imageUrl=${encodeURIComponent(originalImageUrl)}&filename=${encodeURIComponent(filename)}`;

        const response = await fetch(fetchProxyUrl);
        if (!response.ok) throw new Error(`Failed to fetch image: ${originalImageUrl}`);
        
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

      toast({ title: "Download Ready", description: "Your ZIP file has been downloaded." });
    } catch (error) {
      console.error("Failed to create ZIP:", error);
      toast({ variant: "destructive", title: "ZIP Creation Failed", description: "Could not create the ZIP file." });
    }
  };

  const proceedWithDownloadAll = async () => {
    toast({ title: "Preparing downloads...", description: "Your downloads will begin shortly." });

    for (const image of images) {
      try {
        await handleDownloadSingle(image.image_url);
        await new Promise(resolve => setTimeout(resolve, 200)); // Stagger downloads
      } catch (error) {
        console.error(`Failed to download ${image.image_url}:`, error);
      }
    }
    toast({ title: "All downloads initiated", description: "Check your browser's download manager." });
  };
  
  const handleDownloadAll = () => {
    if (images.length === 0) {
      toast({ variant: "destructive", title: "No Images", description: "There are no images to download." });
      return;
    }
    
    if (images.length > 50) {
      setShowDownloadAllConfirmation(true);
    } else {
      proceedWithDownloadAll();
    }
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
            {isSearching || isLoadingMore ? (
              <Button size="lg" variant="destructive" className="h-12 text-lg font-headline" onClick={stopSearch}>
                <XCircle className="mr-2 h-5 w-5" />
                Stop
              </Button>
            ) : (
              <Button size="lg" className="h-12 text-lg font-headline shadow-lg shadow-primary/20 hover:shadow-accent/30 transition-shadow" onClick={handleSearch}>
                <Search className="mr-2 h-5 w-5" />
                Search
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 text-muted-foreground">
          <div className="flex items-center gap-2">
            {(isSearching || isLoadingMore) && <Loader className="h-4 w-4 animate-spin text-primary" />}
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
          {images.map((image, index) => (
            <Card 
              key={image.id}
              className="overflow-hidden group relative border-transparent hover:border-primary hover:shadow-lg hover:shadow-primary/20 transition-all duration-300 transform hover:-translate-y-1"
              onClick={() => {
                setSelectedImageSrc(image.image_url);
                setCurrentImageIndex(index);
                setShowDialog(true);
              }}
            >
              <Image
                src={`/api/image-proxy?imageUrl=${encodeURIComponent(image.image_url)}`}
                alt={`Scraped image ${index + 1}`}
                width={400}
                height={300}
                className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                unoptimized
              />
            </Card>
          ))}
        </div>
        
        {images.length > 0 && images.length < totalImages && (
          <div className="flex justify-center mt-8">
            <Button onClick={handleLoadMore} disabled={isLoadingMore}>
              {isLoadingMore ? (
                <>
                  <Loader className="mr-2 h-4 w-4 animate-spin" />
                  Loading...
                </>
              ) : (
                'Load More'
              )}
            </Button>
          </div>
        )}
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
                className="object-contain max-w-full max-h-full block mx-auto"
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
      
      <AlertDialog open={showDownloadAllConfirmation} onOpenChange={setShowDownloadAllConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to download {images.length} images. This might take a while and consume a significant amount of bandwidth. Are you sure you want to proceed?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              setShowDownloadAllConfirmation(false);
              proceedWithDownloadAll();
            }}>
              Yes, download all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}