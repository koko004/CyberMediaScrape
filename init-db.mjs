// init-db.mjs
// This script is run once on startup to ensure the database table exists.

// We can't use the TypeScript module from /src/lib/db.ts directly
// in this plain JS script, so we'll recreate the connection logic.
// It's simple and avoids complex pathing/module resolution issues.
import pg from 'pg';

const { Pool } = pg;

const createTableQuery = `
  CREATE TABLE IF NOT EXISTS reddit_images (
    id SERIAL PRIMARY KEY,
    source_name VARCHAR(255) NOT NULL,
    source_type VARCHAR(50) NOT NULL,
    image_url TEXT NOT NULL,
    post_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  );
`;

async function initializeDatabase() {
  // The script will retry connecting a few times, as the DB container might not be ready immediately.
  const maxRetries = 5;
  const retryDelay = 3000; // 3 seconds
  let client;

  for (let i = 0; i < maxRetries; i++) {
    try {
      const pool = new Pool({
        connectionString: process.env.POSTGRES_URL,
      });

      client = await pool.connect();
      await client.query(createTableQuery);
      await client.release();
      await pool.end();
      
      console.log("✅ Database initialized successfully. Table 'reddit_images' is ready.");
      return; // Success, exit the function
    } catch (err) {
      console.error(`Attempt ${i + 1}/${maxRetries}: Failed to connect or initialize the database. Retrying in ${retryDelay / 1000}s...`);
      console.error('Error:', err.message);
      if (i === maxRetries - 1) {
        console.error("❌ Maximum retries reached. Could not initialize database.");
        process.exit(1); // Exit with an error code if initialization fails after all retries
      }
      await new Promise(res => setTimeout(res, retryDelay));
    }
  }
}

initializeDatabase();
