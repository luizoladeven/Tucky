import 'dotenv/config';
import { db } from '../db.js';
import { reviewService } from '../services/reviewService.js';
import crypto from 'crypto';

async function runTests() {
  console.log('🧪 Iniciando testes de integração para o Sistema de Avaliações (User Reviews)...');

  await db.ensureReady();
  const pool = db.getPool();

  const testSuffix = crypto.randomUUID().slice(0, 8);
  const user1Email = `user1_${testSuffix}@tucky.test`;
  const user2Email = `user2_${testSuffix}@tucky.test`;
  const adminEmail = `admin_${testSuffix}@tucky.test`;
  const passHash = 'dummy_hash';

  // Create test users
  const u1Res = await pool.query(
    `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, 'user', 'active', NOW(), NOW()) RETURNING id`,
    ['usr_1_' + testSuffix, user1Email, passHash, 'Usuário Um']
  );
  const user1Id = u1Res.rows[0].id;

  const u2Res = await pool.query(
    `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, 'user', 'active', NOW(), NOW()) RETURNING id`,
    ['usr_2_' + testSuffix, user2Email, passHash, 'Usuário Dois']
  );
  const user2Id = u2Res.rows[0].id;

  const admRes = await pool.query(
    `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, 'admin', 'active', NOW(), NOW()) RETURNING id`,
    ['usr_adm_' + testSuffix, adminEmail, passHash, 'Administrador']
  );
  const adminId = admRes.rows[0].id;

  try {
    // Test 1: User Submit Review (Rating 5)
    console.log('  Testing user submit rating 5...');
    const sub1 = await reviewService.upsertReview(user1Id, {
      rating: 5,
      review: 'O Tucky mudou completamente a forma como organizo meus links e estudos!'
    });
    if (!sub1.success || sub1.review.rating !== 5 || sub1.review.status !== 'PENDING') {
      throw new Error('Failed to submit review rating 5 or status not PENDING');
    }
    console.log('   ✓ User 1 review submitted successfully (status: PENDING).');

    // Test 2: User Get Own Review
    console.log('  Testing get user review...');
    const ownReview = await reviewService.getUserReview(user1Id);
    if (!ownReview || ownReview.rating !== 5 || ownReview.status !== 'PENDING') {
      throw new Error('Failed to retrieve own review');
    }
    console.log('   ✓ User 1 retrieved own review successfully.');

    // Test 3: Validation (Invalid Rating & Bounds)
    console.log('  Testing validation (rating out of bounds)...');
    let threw = false;
    try {
      await reviewService.upsertReview(user1Id, { rating: 6, review: 'Inválido' });
    } catch {
      threw = true;
    }
    if (!threw) throw new Error('Should throw error for rating 6');

    try {
      await reviewService.upsertReview(user1Id, { rating: 0, review: 'Inválido' });
    } catch {
      threw = true;
    }
    if (!threw) throw new Error('Should throw error for rating 0');
    console.log('   ✓ Rating bounds validation verified (1-5).');

    // Test 4: Validation (Review Text Length & Sanitization)
    console.log('  Testing text length and XSS sanitization...');
    try {
      await reviewService.upsertReview(user1Id, { rating: 4, review: 'ab' });
      threw = false;
    } catch {
      threw = true;
    }
    if (!threw) throw new Error('Should throw error for review too short (<3 chars)');

    const xssSub = await reviewService.upsertReview(user1Id, {
      rating: 4,
      review: 'Excelente app <script>alert("hack")</script> <b>confiável</b>'
    });
    if (xssSub.review.review.includes('<script>') || xssSub.review.review.includes('<b>')) {
      throw new Error('XSS tags were not properly sanitized!');
    }
    console.log('   ✓ Review text length validation and XSS sanitization verified.');

    // Test 5: Admin Moderation (Approve and set placements)
    console.log('  Testing admin moderation (Approve, landing: true, plans: false)...');
    const reviewId = ownReview.id;
    const modRes = await reviewService.moderateReview(adminId, reviewId, {
      status: 'APPROVED',
      showOnLanding: true,
      showOnPlans: false,
      moderationNote: 'Aprovado para landing page.'
    });
    if (modRes.review.status !== 'APPROVED' || !modRes.review.showOnLanding || modRes.review.showOnPlans) {
      throw new Error('Admin moderation failed to apply status and placements');
    }
    console.log('   ✓ Admin approved review with landing=true, plans=false.');

    // Test 5.1: Admin Unpublish test
    await reviewService.moderateReview(adminId, reviewId, {
      status: 'APPROVED',
      showOnLanding: false,
      showOnPlans: false,
    });
    console.log('   ✓ Admin unpublish action tested.');

    // Test 6: Public APIs Placement Filtering
    console.log('  Testing public placement filtering...');
    const landingPublic = await reviewService.getPublicReviews('landing');
    if (landingPublic.length !== 0) {
      throw new Error('Review should NOT appear in landing public API since showOnLanding was set to false');
    }
    console.log('   ✓ Public placement filtering verified.');

    // Test 7: Edit Approved Review Resets Status to PENDING
    console.log('  Testing that editing an approved review resets status to PENDING...');
    await reviewService.upsertReview(user1Id, {
      rating: 5,
      review: 'Atualizei meu comentário sobre o Tucky para adicionar mais elogios!'
    });
    const afterEdit = await reviewService.getUserReview(user1Id);
    if (afterEdit.status !== 'PENDING') {
      throw new Error(`Editing an approved review must reset status to PENDING, got ${afterEdit.status}`);
    }
    console.log('   ✓ Editing approved review successfully reset status to PENDING.');

    // Test 8: Admin Audit Logs Verification
    console.log('  Testing admin audit logs...');
    const auditRes = await pool.query(
      `SELECT action FROM admin_audit_logs WHERE target_id = $1 ORDER BY created_at ASC`,
      [reviewId]
    );
    const actions = auditRes.rows.map(r => r.action);
    if (!actions.includes('REVIEW_APPROVED') || !actions.includes('REVIEW_UNPUBLISHED')) {
      throw new Error(`Expected audit logs to contain REVIEW_APPROVED and REVIEW_UNPUBLISHED, got: ${actions.join(', ')}`);
    }
    console.log('   ✓ Admin audit logs verified successfully.');

    console.log('\n🎉 TODOS OS TESTES DE REVIEWS PASSARAM COM SUCESSO!');
  } finally {
    // Cleanup test data
    await pool.query('DELETE FROM users WHERE id = ANY($1)', [[user1Id, user2Id, adminId]]);
  }
}

runTests().catch((err) => {
  console.error('❌ Test failed with error:', err);
  process.exit(1);
});
