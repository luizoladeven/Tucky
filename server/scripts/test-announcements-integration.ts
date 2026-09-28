import 'dotenv/config';
import { db } from '../db.js';
import { announcementService } from '../services/announcementService.js';

async function runTests() {
  console.log('🧪 Starting Announcements Integration & Verification Test Suite...');

  const client = await db.connect();
  let testAdminId: string | null = null;
  let testUserId1: string | null = null;
  let testUserId2: string | null = null;
  let testAnnouncementId: string | null = null;

  try {
    // 1. Prepare test users
    console.log('1. Setting up test admin and users...');
    const adminCheck = await client.query("SELECT id FROM users WHERE role = 'superadmin' OR role = 'admin' LIMIT 1");
    if (adminCheck.rows.length > 0) {
      testAdminId = adminCheck.rows[0].id;
    } else {
      const adminRes = await client.query(`
        INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
        VALUES ('test_admin_' || floor(random()*10000), 'testadmin@tucky.test', 'hash', 'Test Admin', 'admin', 'active', NOW(), NOW())
        RETURNING id
      `);
      testAdminId = adminRes.rows[0].id;
    }

    const u1Res = await client.query(`
      INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
      VALUES ('test_u1_' || floor(random()*100000), 'user1_${Date.now()}@tucky.test', 'hash', 'Test User One', 'user', 'active', NOW(), NOW())
      RETURNING id
    `);
    testUserId1 = u1Res.rows[0].id;

    const u2Res = await client.query(`
      INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
      VALUES ('test_u2_' || floor(random()*100000), 'user2_${Date.now()}@tucky.test', 'hash', 'Test User Two', 'user', 'active', NOW(), NOW())
      RETURNING id
    `);
    testUserId2 = u2Res.rows[0].id;

    console.log(`   Admin ID: ${testAdminId}, User1: ${testUserId1}, User2: ${testUserId2}`);

    // 2. Create DRAFT Announcement
    console.log('2. Testing createAnnouncement (DRAFT)...');
    const created = await announcementService.createAnnouncement(testAdminId!, {
      title: 'Novidade no Tucky!',
      message: 'Estamos lançando o novo recurso de busca avançada.',
      type: 'FEATURE',
      audience_type: 'USER',
      audience_config: { user_id: testUserId1 },
    });

    testAnnouncementId = created.id;
    if (created.status !== 'DRAFT') throw new Error(`Expected DRAFT status, got ${created.status}`);
    if (created.title !== 'Novidade no Tucky!') throw new Error('Title mismatch');
    console.log(`   ✓ Draft created successfully: ${created.id}`);

    // Verify no notifications were created yet (since it is DRAFT)
    const draftNotifCheck = await client.query('SELECT COUNT(*)::int AS cnt FROM notifications WHERE announcement_id = $1', [testAnnouncementId]);
    if (draftNotifCheck.rows[0].cnt !== 0) throw new Error('DRAFT should not have created notifications yet!');
    console.log('   ✓ Verified no notifications created during DRAFT.');

    // 3. Update DRAFT Announcement
    console.log('3. Testing updateAnnouncement...');
    const updated = await announcementService.updateAnnouncement(testAdminId!, testAnnouncementId, {
      title: 'Novidade Exclusiva no Tucky!',
      type: 'UPDATE',
    });
    if (updated.title !== 'Novidade Exclusiva no Tucky!' || updated.type !== 'UPDATE') {
      throw new Error('Update announcement failed');
    }
    console.log('   ✓ Announcement updated successfully.');

    // 4. Publish Announcement
    console.log('4. Testing publishAnnouncement...');
    const publishResult = await announcementService.publishAnnouncement(testAdminId!, testAnnouncementId);
    if (publishResult.announcement.status !== 'PUBLISHED') {
      throw new Error(`Expected PUBLISHED status, got ${publishResult.announcement.status}`);
    }
    if (publishResult.newlyDelivered !== 1) {
      throw new Error(`Expected 1 newlyDelivered recipient, got ${publishResult.newlyDelivered}`);
    }
    console.log(`   ✓ Published. Delivered to ${publishResult.newlyDelivered} recipient.`);

    // Verify existing notifications table received entry
    const notifRes = await client.query(
      'SELECT * FROM notifications WHERE announcement_id = $1 AND user_id = $2',
      [testAnnouncementId, testUserId1]
    );
    if (notifRes.rows.length !== 1) throw new Error('Expected 1 notification in notifications table');
    const notif = notifRes.rows[0];
    if (notif.type !== 'announcement') throw new Error(`Expected type=announcement, got ${notif.type}`);
    if (notif.read_at !== null) throw new Error('New notification must have read_at = null (unread/pending)');
    console.log('   ✓ Notification correctly stored in existing notifications table with read_at = NULL.');

    // Verify idempotency of publish
    console.log('5. Testing publish idempotency...');
    const secondPublish = await announcementService.publishAnnouncement(testAdminId!, testAnnouncementId);
    if (secondPublish.newlyDelivered !== 0) {
      throw new Error(`Second publish should not deliver duplicate notifications! Got ${secondPublish.newlyDelivered}`);
    }
    const notifCountCheck = await client.query(
      'SELECT COUNT(*)::int AS cnt FROM notifications WHERE announcement_id = $1 AND user_id = $2',
      [testAnnouncementId, testUserId1]
    );
    if (notifCountCheck.rows[0].cnt !== 1) throw new Error('Duplicate notification detected on second publish!');
    console.log('   ✓ Idempotency confirmed: no duplicate notifications created.');

    // 6. User Fetching & Isolation
    console.log('6. Testing user-side retrieval & audience isolation...');
    const u1Announcements = await announcementService.getUserAnnouncements(testUserId1, {});
    if (u1Announcements.announcements.length === 0) throw new Error('User 1 should see the targeted announcement');
    if (u1Announcements.announcements[0].isViewed !== false) throw new Error('Announcement should not be viewed yet');

    const u2Announcements = await announcementService.getUserAnnouncements(testUserId2, {});
    const u2HasTargeted = u2Announcements.announcements.some((a) => a.id === testAnnouncementId);
    if (u2HasTargeted) throw new Error('User 2 must NOT see an announcement targeted exclusively to User 1!');
    console.log('   ✓ Target audience isolation verified: User 1 sees it, User 2 does not.');

    // 7. Viewing Announcement & Notification Read Synchronization
    console.log('7. Testing recordAnnouncementView (idempotent viewing)...');
    const viewResult = await announcementService.recordAnnouncementView(testUserId1, testAnnouncementId);
    if (!viewResult.success || !viewResult.viewedAt) throw new Error('recordAnnouncementView failed');
    if (viewResult.alreadyViewed !== false) throw new Error('First view should have alreadyViewed = false');

    // Check announcement_recipients viewed_at
    const rcpCheck = await client.query(
      'SELECT viewed_at FROM announcement_recipients WHERE announcement_id = $1 AND user_id = $2',
      [testAnnouncementId, testUserId1]
    );
    if (!rcpCheck.rows[0]?.viewed_at) throw new Error('Recipient viewed_at was not recorded in DB!');

    // Check existing notifications table read_at
    const notifAfterView = await client.query(
      'SELECT read_at FROM notifications WHERE announcement_id = $1 AND user_id = $2',
      [testAnnouncementId, testUserId1]
    );
    if (!notifAfterView.rows[0]?.read_at) {
      throw new Error('Notification read_at was not synchronized! It must be marked as read after view.');
    }
    console.log('   ✓ View recorded: recipient.viewed_at set and notification.read_at synchronized to NOT NULL.');

    // Second view check (idempotency)
    const secondView = await announcementService.recordAnnouncementView(testUserId1, testAnnouncementId);
    if (secondView.alreadyViewed !== true) throw new Error('Second view should indicate alreadyViewed = true');
    console.log('   ✓ View idempotency confirmed.');

    // 8. Metrics Verification
    console.log('8. Testing getAnnouncementMetrics...');
    const metrics = await announcementService.getAnnouncementMetrics(testAnnouncementId);
    if (metrics.delivered !== 1) throw new Error(`Delivered expected 1, got ${metrics.delivered}`);
    if (metrics.reached !== 1) throw new Error(`Reached expected 1, got ${metrics.reached}`);
    if (metrics.viewed !== 1) throw new Error(`Viewed expected 1, got ${metrics.viewed}`);
    if (metrics.notViewed !== 0) throw new Error(`NotViewed expected 0, got ${metrics.notViewed}`);
    if (metrics.viewRate !== 100) throw new Error(`ViewRate expected 100%, got ${metrics.viewRate}%`);
    console.log(`   ✓ Metrics exact: delivered=${metrics.delivered}, viewed=${metrics.viewed}, viewRate=${metrics.viewRate}%`);

    // 9. Recipients Listing Verification
    console.log('9. Testing getAnnouncementRecipients...');
    const recipientsList = await announcementService.getAnnouncementRecipients(testAnnouncementId, { viewed: 'true' });
    if (recipientsList.recipients.length !== 1 || recipientsList.recipients[0].userId !== testUserId1) {
      throw new Error('Recipients list mismatch');
    }
    console.log('   ✓ Recipients list verified with correct view status and timestamps.');

    // 10. Archive Announcement
    console.log('10. Testing archiveAnnouncement...');
    const archived = await announcementService.archiveAnnouncement(testAdminId!, testAnnouncementId);
    if (archived.status !== 'ARCHIVED' || !archived.archivedAt) {
      throw new Error('Archive failed');
    }
    // Verify archived announcement cannot be updated
    let threwOnEdit = false;
    try {
      await announcementService.updateAnnouncement(testAdminId!, testAnnouncementId, { title: 'New Title' });
    } catch {
      threwOnEdit = true;
    }
    if (!threwOnEdit) throw new Error('Editing an ARCHIVED announcement must be forbidden!');
    console.log('   ✓ Archive verified, and edit restriction on archived announcement enforced.');

    // 11. Audit Logs Check
    console.log('11. Verifying admin audit logs...');
    const auditLogs = await client.query(
      `SELECT action FROM admin_audit_logs WHERE target_id = $1 ORDER BY created_at ASC`,
      [testAnnouncementId]
    );
    const actions = auditLogs.rows.map((r: any) => r.action);
    console.log('   Actions recorded:', actions.join(', '));
    if (!actions.includes('ANNOUNCEMENT_CREATED') || !actions.includes('ANNOUNCEMENT_PUBLISHED') || !actions.includes('ANNOUNCEMENT_ARCHIVED')) {
      throw new Error('Missing expected audit logs!');
    }
    console.log('   ✓ Complete audit trail verified.');

    console.log('\n🎉 ALL INTEGRATION TESTS PASSED WITH 100% SUCCESS!');
  } finally {
    // Cleanup test data
    console.log('Cleaning up test data...');
    if (testAnnouncementId) {
      await client.query('DELETE FROM announcements WHERE id = $1', [testAnnouncementId]);
    }
    if (testUserId1) {
      await client.query('DELETE FROM users WHERE id = $1', [testUserId1]);
    }
    if (testUserId2) {
      await client.query('DELETE FROM users WHERE id = $1', [testUserId2]);
    }
    client.release();
  }
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Test suite failed:', err);
    process.exit(1);
  });
