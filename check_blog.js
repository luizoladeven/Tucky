import { db } from './server/db.js';

async function run() {
  try {
    const res = await db.query('SELECT id, title, slug, status FROM blog_posts');
    console.log('ALL BLOG POSTS:', res.rows);
  } catch (err) {
    console.error('Error:', err);
  } finally {
    process.exit(0);
  }
}

run();
