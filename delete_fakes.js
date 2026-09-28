import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

async function deleteFakeUsers() {
  console.log('Finding fake test users...');
  const fakeUsers = await pool.query("SELECT id, name, email FROM users WHERE email LIKE '%@tucky.test'");
  console.log(`Found ${fakeUsers.rows.length} fake users:`, fakeUsers.rows);

  if (fakeUsers.rows.length === 0) {
    console.log('No fake users found.');
    await pool.end();
    return;
  }

  const ids = fakeUsers.rows.map(u => u.id);

  // Clean audit logs referencing these users as admin_id or target_id
  await pool.query("UPDATE admin_audit_logs SET admin_id = NULL WHERE admin_id = ANY($1)", [ids]);
  await pool.query("DELETE FROM admin_audit_logs WHERE target_id = ANY($1) AND target_type = 'user'", [ids]);

  // Clean announcements
  await pool.query("DELETE FROM announcement_recipients WHERE user_id = ANY($1)", [ids]);
  await pool.query("DELETE FROM announcements WHERE created_by = ANY($1)", [ids]);

  // Clean reviews reviewed_by
  await pool.query("UPDATE user_reviews SET reviewed_by = NULL WHERE reviewed_by = ANY($1)", [ids]);

  // Clean blog posts created_by
  await pool.query("UPDATE blog_posts SET created_by = NULL WHERE created_by = ANY($1)", [ids]);

  // Clean blacklists created_by
  await pool.query("UPDATE domain_blacklist SET created_by = NULL WHERE created_by = ANY($1)", [ids]);

  // Delete from users (ON DELETE CASCADE removes settings, collections, links, user_sessions, subscriptions, etc.)
  const deleteRes = await pool.query("DELETE FROM users WHERE id = ANY($1)", [ids]);
  console.log(`Successfully deleted ${deleteRes.rowCount} fake users from database!`);

  const remaining = await pool.query("SELECT id, name, email, role, status FROM users ORDER BY created_at DESC");
  console.log('Remaining real users in database:');
  console.log(remaining.rows);

  await pool.end();
}

deleteFakeUsers().catch(console.error);
