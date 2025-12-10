import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET() {
  try {
    const client = await pool.connect();
    const query = `
      CREATE TABLE IF NOT EXISTS reddit_images (
        id SERIAL PRIMARY KEY,
        source_name VARCHAR(255) NOT NULL,
        source_type VARCHAR(50) NOT NULL,
        image_url TEXT NOT NULL,
        post_url TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await client.query(query);
    client.release();
    return NextResponse.json({ message: "Table 'reddit_images' created successfully." });
  } catch (error) {
    console.error('Error creating table:', error);
    return NextResponse.json({ error: 'Failed to create table.' }, { status: 500 });
  }
}
