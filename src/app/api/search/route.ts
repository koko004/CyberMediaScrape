import pool from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const target = searchParams.get('target');
  const type = searchParams.get('type');
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = 100; // As requested by the user
  const offset = (page - 1) * limit;

  if (!target || !type) {
    return NextResponse.json({ error: 'Target and type are required' }, { status: 400 });
  }

  try {
    const client = await pool.connect();
    
    try {
      // 1. Check if the target source exists in the database
      const checkExistenceQuery = 'SELECT 1 FROM reddit_images WHERE source_name ILIKE $1 AND source_type = $2 LIMIT 1';
      const { rowCount: existingSourceCount } = await client.query(checkExistenceQuery, [target, type]);

      if (existingSourceCount === 0) {
        // 2. If not found, trigger the scrape API for this source and wait for it to complete.
        console.log(`Scraping for new ${type}: ${target}. Please wait...`);
        const scrapeUrl = `http://localhost:3000/api/scrape?target=${encodeURIComponent(target)}&type=${encodeURIComponent(type)}`;

        try {
          const scrapeResponse = await fetch(scrapeUrl);
          if (!scrapeResponse.ok) {
            const errorBody = await scrapeResponse.json();
            console.error(`Failed to trigger scrape for ${target}: ${scrapeResponse.status} ${scrapeResponse.statusText}`, errorBody);
            // Throw an error that will be caught by the outer catch block and sent to the client.
            throw new Error(`Failed to scrape the data source (Status: ${scrapeResponse.status}). Details: ${errorBody.details || 'Unknown'}`);
          }
          const scrapeResult = await scrapeResponse.json();
          console.log(`Scrape completed for ${target}: ${scrapeResult.message}`);
        } catch (scrapeError) {
          // This catches fetch errors (e.g., network issues) and the thrown error from a bad response.
          console.error(`An error occurred during the scrape process for ${target}:`, scrapeError);
          // Propagate the error to be sent as a 500 response to the client.
          throw new Error(`Failed to fetch new data. Reason: ${scrapeError.message}`);
        }
      }

      // 3. Perform the search query with pagination
      const totalCountQuery = `
        SELECT COUNT(*) FROM reddit_images WHERE source_name ILIKE $1 AND source_type = $2;
      `;
      const totalCountResult = await client.query(totalCountQuery, ['%' + target + '%', type]);
      const total = parseInt(totalCountResult.rows[0].count, 10);
      
      const paginatedQuery = `
        SELECT * FROM reddit_images WHERE source_name ILIKE $1 AND source_type = $2
        ORDER BY created_at DESC
        LIMIT $3 OFFSET $4;
      `;
      const { rows } = await client.query(paginatedQuery, ['%' + target + '%', type, limit, offset]);
      
      return NextResponse.json({ 
        images: rows,
        total,
        currentPage: page,
      });
    } finally {
      client.release(); // Ensure the client is always released
    }
  } catch (error) {
    console.error('Error searching images:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ error: 'Failed to search images', details: errorMessage }, { status: 500 });
  }
}
