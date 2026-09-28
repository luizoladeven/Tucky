import 'dotenv/config';
import { db } from '../db.js';

export async function runAnnouncementsMigrations(): Promise<void> {
  const client = await db.connect();
  try {
    console.log('[Migration] Creating announcements and announcement_recipients tables...');

    await client.query(`
      CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'DRAFT',
        audience_type TEXT NOT NULL DEFAULT 'ALL',
        audience_config JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        published_at TIMESTAMPTZ,
        archived_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_announcements_status ON announcements(status);
      CREATE INDEX IF NOT EXISTS idx_announcements_published_at ON announcements(published_at DESC);
      CREATE INDEX IF NOT EXISTS idx_announcements_type ON announcements(type);
      CREATE INDEX IF NOT EXISTS idx_announcements_created_at ON announcements(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_announcements_audience_type ON announcements(audience_type);

      CREATE TABLE IF NOT EXISTS announcement_recipients (
        id TEXT PRIMARY KEY,
        announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        notification_id TEXT REFERENCES notifications(id) ON DELETE SET NULL,
        delivered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        viewed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_announcement_user UNIQUE (announcement_id, user_id)
      );

      CREATE INDEX IF NOT EXISTS idx_announcement_recipients_announcement_id ON announcement_recipients(announcement_id);
      CREATE INDEX IF NOT EXISTS idx_announcement_recipients_user_id ON announcement_recipients(user_id);
      CREATE INDEX IF NOT EXISTS idx_announcement_recipients_viewed_at ON announcement_recipients(viewed_at);
      CREATE INDEX IF NOT EXISTS idx_announcement_recipients_ann_user ON announcement_recipients(announcement_id, user_id);

      ALTER TABLE notifications 
        ADD COLUMN IF NOT EXISTS announcement_id TEXT REFERENCES announcements(id) ON DELETE CASCADE;

      CREATE INDEX IF NOT EXISTS idx_notifications_announcement_id ON notifications(announcement_id);
    `);

    console.log('[Migration] Announcements tables and indexes created successfully in Neon.');
  } finally {
    client.release();
  }
}

if (process.argv[1]?.endsWith('migrate-announcements.ts') || process.argv[1]?.endsWith('migrate-announcements.js')) {
  runAnnouncementsMigrations()
    .then(() => {
      console.log('Announcements migration completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
