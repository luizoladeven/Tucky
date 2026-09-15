import pg from 'pg';
import 'dotenv/config';
const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
pool.query(`
  DROP TABLE IF EXISTS settings, tags, links, collections, users CASCADE;
`).then(() => {
  console.log('Tables dropped');
  process.exit(0);
}).catch(console.error);
