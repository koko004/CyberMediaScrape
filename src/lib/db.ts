import { Pool } from 'pg';

// Create a new connection pool.
// The configuration is automatically read from environment variables.
// See: https://node-postgres.com/features/connecting
const pool = new Pool({
  connectionString: process.env.POSTGRES_URL,
});

export default pool;
