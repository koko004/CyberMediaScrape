import { NextResponse } from 'next/server';
import pool from '@/lib/db';

const decodeHtmlEntities = (text: string) => {
  return text.replace(/&amp;/g, '&')
             .replace(/&lt;/g, '<')
             .replace(/&gt;/g, '>')
             .replace(/&quot;/g, '"')
             .replace(/&#039;/g, "'");
};

interface RedditPost {
  kind: string;
  data: {
    permalink: string;
    url: string;
    post_hint?: string;
    is_video: boolean;
    subreddit: string;
    preview?: { // Add this
      images: {
        source: {
          url: string;
          width: number;
          height: number;
        };
        resolutions: {
          url: string;
          width: number;
          height: number;
        }[];
        variants: {};
        id: string;
      }[];
      enabled: boolean;
    };
  };
}

// Helper to check if a URL is an image
const isImageUrl = (url: string): boolean => {
  return url.match(/\.(jpeg|jpg|gif|png)$/) != null;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const target = searchParams.get('target');
  const type = searchParams.get('type');

  if (!target || !type) {
    return NextResponse.json({ error: 'Target and type parameters are required' }, { status: 400 });
  }

  const maxImagesToScrape = 5000; // Define a reasonable maximum to avoid excessive scraping
  const imagesPerRequest = 100; // Max allowed by Reddit API

  let allImagePosts: RedditPost[] = [];
  let after: string | null = null;
  let scrapedCount = 0;

  let client; // Declare client here so it's available in finally

  try {
    client = await pool.connect(); // Connect inside the try

    while (scrapedCount < maxImagesToScrape) {
      const currentRedditUrl = type === 'user'
        ? `https://www.reddit.com/user/${target}/submitted.json?limit=${imagesPerRequest}${after ? `&after=${after}` : ''}`
        : `https://www.reddit.com/r/${target}/hot.json?limit=${imagesPerRequest}${after ? `&after=${after}` : ''}`;

      const redditResponse = await fetch(currentRedditUrl);
      if (!redditResponse.ok) {
        if (redditResponse.status === 403) {
            console.warn(`[Scrape API] Forbidden access to ${target}. Stopping pagination.`);
            break; 
        }
        throw new Error(`Failed to fetch from Reddit: ${redditResponse.statusText}`);
      }
      const redditData = await redditResponse.json();
      console.log(`[Scrape API] Fetched ${redditData.data.children.length} posts from Reddit for target: ${target}`);

      if (!redditData || !redditData.data || !redditData.data.children || redditData.data.children.length === 0) {
        console.log(`[Scrape API] No more posts from Reddit for target: ${target}. Stopping pagination.`);
        break;
      }

      const newImagePosts = redditData.data.children.filter((post: RedditPost) =>
        !post.data.is_video &&
        (post.data.post_hint === 'image' || isImageUrl(post.data.url) || (post.data.preview?.images?.length > 0))
      );
      console.log(`[Scrape API] Filtered down to ${newImagePosts.length} image posts for target: ${target}`);

      for (const post of newImagePosts) {
        let imageUrl = '';

        if (isImageUrl(post.data.url)) {
          imageUrl = post.data.url;
        } else if (post.data.preview && post.data.preview.images && post.data.preview.images.length > 0) {
          imageUrl = decodeHtmlEntities(post.data.preview.images[0].source.url);
        }
        const postUrl = `https://www.reddit.com${post.data.permalink}`;
        
        console.log(`[Scrape API] Considering image: ${imageUrl} for target: ${target}`);

        if (imageUrl && imageUrl.trim() !== '') {
          const existingImage = await client.query('SELECT 1 FROM reddit_images WHERE image_url = $1', [imageUrl]);
          
          if (existingImage.rowCount === 0) {
            await client.query(
              'INSERT INTO reddit_images (source_name, source_type, image_url, post_url) VALUES ($1, $2, $3, $4)',
              [target, type, imageUrl, postUrl]
            );
            scrapedCount++;
            allImagePosts.push(post);
            console.log(`[Scrape API] Inserted new image: ${imageUrl}`);
            if (scrapedCount >= maxImagesToScrape) break;
          } else {
            console.log(`[Scrape API] Image already exists, skipping: ${imageUrl}`);
          }
        }
      }

      after = redditData.data.after;
      if (!after) {
        console.log(`[Scrape API] No 'after' token from Reddit for target: ${target}. Stopping pagination.`);
        break;
      }
    }

    return NextResponse.json({ message: `Scraped and stored ${scrapedCount} new images for "${target}".` });

  } catch (error) {
    console.error('Scraping failed:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ error: `Failed to scrape ${type}.`, details: errorMessage }, { status: 500 });
  } finally {
    if (client) { // Ensure client is defined before releasing
      client.release();
    }
  }
}