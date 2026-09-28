import 'dotenv/config';
import { db } from '../db.js';
import { adminService } from '../services/adminService.js';
import { getUserEntitlement, POLAR_PRODUCTS } from '../services/billingService.js';

async function runManualProTests() {
  console.log('====================================================');
  console.log('👑 INICIANDO TESTES DO PRO MANUAL INDEPENDENTE (NEON/POSTGRES)');
  console.log('====================================================');

  await db.ensureReady();
  const pool = db.getPool();
  const client = await pool.connect();

  const timestamp = Date.now();
  const adminId = `test_admin_${timestamp}`;
  const user1Id = `test_user1_${timestamp}`;
  const user2Id = `test_user2_${timestamp}`;

  try {
    // 0. Setup: Clean any previous test artifacts and create test users
    console.log('\n[0] Preparando usuários de teste no Neon...');
    await client.query(
      `INSERT INTO users (id, email, password_hash, name, role, status)
       VALUES 
        ($1, $2, 'hash', 'Test Admin', 'admin', 'active'),
        ($3, $4, 'hash', 'Test Free User', 'user', 'active'),
        ($5, $6, 'hash', 'Test Paid User', 'user', 'active')
       ON CONFLICT (id) DO NOTHING`,
      [
        adminId, `admin_${timestamp}@tucky.test`,
        user1Id, `user1_${timestamp}@tucky.test`,
        user2Id, `user2_${timestamp}@tucky.test`,
      ]
    );

    await client.query(
      `INSERT INTO settings (user_id, is_pro, is_manual_pro)
       VALUES ($1, false, false), ($2, false, false)
       ON CONFLICT (user_id) DO UPDATE SET is_pro = false, is_manual_pro = false`,
      [user1Id, user2Id]
    );

    let passedCount = 0;
    const totalTests = 10;

    // TEST 1: Promover usuário a Pro Manualmente
    console.log('\n[1/10] Teste: Promover usuário Free para Pro manual...');
    const promoteRes = await adminService.updateUserPlan({
      userId: user1Id,
      isPro: true,
      adminId,
      reason: 'Acesso VIP de Teste',
      ipAddress: '127.0.0.1',
      userAgent: 'TestRunner/1.0',
    });

    if (promoteRes.success && promoteRes.newPlan === 'pro') {
      const setCheck = await client.query('SELECT is_pro, is_manual_pro FROM settings WHERE user_id = $1', [user1Id]);
      const subCheck = await client.query('SELECT COUNT(*)::int AS count FROM subscriptions WHERE user_id = $1', [user1Id]);
      const auditCheck = await client.query(
        "SELECT action, details FROM admin_audit_logs WHERE target_id = $1 AND action = 'MANUAL_PRO_GRANTED' ORDER BY created_at DESC LIMIT 1",
        [user1Id]
      );

      const isProInSettings = Boolean(setCheck.rows[0]?.is_pro);
      const isManualProInSettings = Boolean(setCheck.rows[0]?.is_manual_pro);
      const noSubscriptionCreated = subCheck.rows[0].count === 0;
      const auditLogged = auditCheck.rows.length > 0 && (
        typeof auditCheck.rows[0].details === 'string'
          ? auditCheck.rows[0].details.includes('Acesso VIP de Teste')
          : auditCheck.rows[0].details?.reason === 'Acesso VIP de Teste'
      );

      if (isProInSettings && isManualProInSettings && noSubscriptionCreated && auditLogged) {
        console.log('  ✅ Sucesso: Usuário promovido a PRO; is_manual_pro=true; NENHUMA subscription criada; auditoria gravada.');
        passedCount++;
      } else {
        throw new Error(`Falha no Teste 1: isPro=${isProInSettings}, isManual=${isManualProInSettings}, subCount=${subCheck.rows[0].count}`);
      }
    } else {
      throw new Error(`Falha no Teste 1: updateUserPlan retornou ${JSON.stringify(promoteRes)}`);
    }

    // TEST 2: Refresh (getUserEntitlement)
    console.log('\n[2/10] Teste: Simulação de Refresh (getUserEntitlement)...');
    const ent1 = await getUserEntitlement(user1Id);
    if (ent1.isPro === true && ent1.isManualPro === true && ent1.subscriptionId === null && ent1.status === 'active') {
      const setCheck2 = await client.query('SELECT is_pro FROM settings WHERE user_id = $1', [user1Id]);
      if (Boolean(setCheck2.rows[0]?.is_pro) === true) {
        console.log('  ✅ Sucesso: getUserEntitlement retorna isPro=true, isManualPro=true e settings.is_pro permanece true.');
        passedCount++;
      } else {
        throw new Error('Falha no Teste 2: settings.is_pro foi alterado para false');
      }
    } else {
      throw new Error(`Falha no Teste 2: ${JSON.stringify(ent1)}`);
    }

    // TEST 3: Logout/Login e Perfil
    console.log('\n[3/10] Teste: Simulação de Logout/Login (getUserProfile)...');
    const profile1 = await db.getUserProfile(user1Id);
    if (profile1 && profile1.isPro === true && profile1.isManualPro === true) {
      console.log('  ✅ Sucesso: Perfil retornado no login/sessão contém isPro=true e isManualPro=true.');
      passedCount++;
    } else {
      throw new Error(`Falha no Teste 3: ${JSON.stringify(profile1)}`);
    }

    // TEST 4: Usuário continua Pro sem Polar
    console.log('\n[4/10] Teste: Usuário continua Pro sem nenhuma subscription Polar...');
    const subCountUser1 = await client.query('SELECT COUNT(*)::int AS count FROM subscriptions WHERE user_id = $1', [user1Id]);
    const entCheckUser1 = await getUserEntitlement(user1Id);
    if (subCountUser1.rows[0].count === 0 && entCheckUser1.isPro === true) {
      console.log('  ✅ Sucesso: Total de subscriptions Polar = 0, e entitlement continua PRO inalterado.');
      passedCount++;
    } else {
      throw new Error('Falha no Teste 4');
    }

    // TEST 5: Redeploy / Startup (db.ensureReady) não altera
    console.log('\n[5/10] Teste: Simulação de Redeploy (db.ensureReady)...');
    await db.ensureReady();
    const setAfterRedeploy = await client.query('SELECT is_pro, is_manual_pro FROM settings WHERE user_id = $1', [user1Id]);
    if (Boolean(setAfterRedeploy.rows[0]?.is_pro) === true && Boolean(setAfterRedeploy.rows[0]?.is_manual_pro) === true) {
      console.log('  ✅ Sucesso: Reinicialização/migração não altera status de Pro manual.');
      passedCount++;
    } else {
      throw new Error('Falha no Teste 5');
    }

    // TEST 6: Sincronização de billing Polar não remove Pro manual
    console.log('\n[6/10] Teste: Sincronização do billing Polar não remove Pro manual...');
    // Chamamos getUserEntitlement múltiplas vezes (o que o webhook e sincronizações fazem)
    const entAfterSync = await getUserEntitlement(user1Id);
    const setAfterSync = await client.query('SELECT is_pro, is_manual_pro FROM settings WHERE user_id = $1', [user1Id]);
    if (entAfterSync.isPro === true && Boolean(setAfterSync.rows[0]?.is_pro) === true) {
      console.log('  ✅ Sucesso: Sincronização do billing respeita a concessão manual e não faz downgrade.');
      passedCount++;
    } else {
      throw new Error('Falha no Teste 6');
    }

    // TEST 7: Revogar Pro manual -> FREE quando não houver subscription real
    console.log('\n[7/10] Teste: Revogar Pro manual (sem subscription real) -> volta para FREE...');
    const revokeRes = await adminService.updateUserPlan({
      userId: user1Id,
      isPro: false,
      adminId,
      reason: 'Término do período de cortesia',
    });

    if (revokeRes.success && revokeRes.newPlan === 'free') {
      const setAfterRevoke = await client.query('SELECT is_pro, is_manual_pro FROM settings WHERE user_id = $1', [user1Id]);
      const entAfterRevoke = await getUserEntitlement(user1Id);
      const auditRevoke = await client.query(
        "SELECT action, details FROM admin_audit_logs WHERE target_id = $1 AND action = 'MANUAL_PRO_REVOKED' ORDER BY created_at DESC LIMIT 1",
        [user1Id]
      );

      const isProNow = Boolean(setAfterRevoke.rows[0]?.is_pro);
      const isManualNow = Boolean(setAfterRevoke.rows[0]?.is_manual_pro);
      const entProNow = entAfterRevoke.isPro;
      const logged = auditRevoke.rows.length > 0 && (
        typeof auditRevoke.rows[0].details === 'string'
          ? auditRevoke.rows[0].details.includes('Término do período de cortesia')
          : auditRevoke.rows[0].details?.reason === 'Término do período de cortesia'
      );

      if (!isProNow && !isManualNow && !entProNow && logged) {
        console.log('  ✅ Sucesso: Pro manual revogado com sucesso; usuário agora é FREE; auditoria registrada.');
        passedCount++;
      } else {
        throw new Error(`Falha no Teste 7: isProNow=${isProNow}, isManualNow=${isManualNow}, entProNow=${entProNow}`);
      }
    } else {
      throw new Error(`Falha no Teste 7: updateUserPlan retornou ${JSON.stringify(revokeRes)}`);
    }

    // TEST 8: Usuário com assinatura paga real permanece PRO mesmo após revogação de manual Pro
    console.log('\n[8/10] Teste: Usuário com subscription Polar real continua PRO mesmo após revogar concessão manual...');
    const realSubId = `sub_polar_real_${timestamp}`;
    const futurePeriodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // Insere uma subscription real da Polar para o User 2
    await client.query(
      `INSERT INTO subscriptions (
        id, user_id, polar_subscription_id, polar_customer_id, polar_product_id,
        plan, status, amount, currency, current_period_end, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, 'monthly', 'active', 1699, 'brl', $6, NOW(), NOW())`,
      [`sub_db_${timestamp}`, user2Id, realSubId, `cust_${user2Id}`, POLAR_PRODUCTS.MONTHLY_ID, futurePeriodEnd]
    );

    // Entitlement inicial do User 2 (deve ser PRO pela subscription real)
    const entUser2Initial = await getUserEntitlement(user2Id);
    if (!entUser2Initial.isPro || entUser2Initial.subscriptionId !== realSubId) {
      throw new Error('Falha no setup do Teste 8: User 2 não está Pro via subscription');
    }

    // Concede Pro manual também para o User 2 (agora possui ambos)
    await adminService.updateUserPlan({ userId: user2Id, isPro: true, adminId, reason: 'Dupla concessão teste' });
    const entUser2Both = await getUserEntitlement(user2Id);
    if (!entUser2Both.isPro) {
      throw new Error('Falha no Teste 8: User 2 deveria ser Pro com ambos');
    }

    // Revoga a concessão manual do User 2
    const revokeUser2Res = await adminService.updateUserPlan({
      userId: user2Id,
      isPro: false,
      adminId,
      reason: 'Revogando apenas Pro manual, mantendo assinatura Polar real',
    });

    if (revokeUser2Res.newPlan !== 'pro') {
      throw new Error(`Falha no Teste 8: newPlan deveria continuar 'pro', mas retornou ${revokeUser2Res.newPlan}`);
    }

    const entUser2Final = await getUserEntitlement(user2Id);
    const setCheckUser2 = await client.query('SELECT is_pro, is_manual_pro FROM settings WHERE user_id = $1', [user2Id]);

    const user2StillPro = entUser2Final.isPro === true && entUser2Final.subscriptionId === realSubId;
    const user2ManualFalse = Boolean(setCheckUser2.rows[0]?.is_manual_pro) === false;
    const user2ProInSettings = Boolean(setCheckUser2.rows[0]?.is_pro) === true;

    if (user2StillPro && user2ManualFalse && user2ProInSettings) {
      console.log('  ✅ Sucesso: User 2 continua PRO devido à subscription Polar ativa, mesmo com is_manual_pro=false.');
      passedCount++;
    } else {
      throw new Error(`Falha no Teste 8: stillPro=${user2StillPro}, manualFalse=${user2ManualFalse}, proSettings=${user2ProInSettings}`);
    }

    // TEST 9: Preservação de assinaturas reais e remoção de fake subscriptions
    console.log('\n[9/10] Teste: Remoção de subscriptions fake e preservação de subscriptions reais...');
    // Inserir propositalmente uma assinatura artificial para testar a remoção
    const fakeSubId = `manual_grant_fake_${timestamp}`;
    await client.query(
      `INSERT INTO subscriptions (
        id, user_id, polar_subscription_id, plan, status, amount, currency, created_at, updated_at
      ) VALUES ($1, $2, $3, 'monthly', 'active', 0, 'usd', NOW(), NOW())`,
      [`sub_fake_${timestamp}`, user1Id, fakeSubId]
    );

    // Executa a query de limpeza segura
    const deleteRes = await client.query("DELETE FROM subscriptions WHERE polar_subscription_id LIKE 'manual_%'");
    console.log(`  -> Subscriptions artificiais removidas com segurança: ${deleteRes.rowCount}`);

    // Verifica que a assinatura real NÃO foi apagada
    const realSubCheck = await client.query('SELECT * FROM subscriptions WHERE polar_subscription_id = $1', [realSubId]);
    const fakeSubCheck = await client.query("SELECT COUNT(*)::int AS count FROM subscriptions WHERE polar_subscription_id LIKE 'manual_%'");

    if (realSubCheck.rows.length === 1 && fakeSubCheck.rows[0].count === 0) {
      console.log('  ✅ Sucesso: Assinatura Polar real foi 100% preservada. Zero assinaturas falsas permanecem.');
      passedCount++;
    } else {
      throw new Error('Falha no Teste 9: Assinatura real foi danificada ou fake subs permaneceram');
    }

    // TEST 10: Métricas de Billing não sofrem interferência
    console.log('\n[10/10] Teste: Validação das métricas de billing (não contaminadas por manual pro)...');
    const billingData = await adminService.getSubscriptionsBilling({});
    // User 1 (que teve Pro manual) não deve aparecer na tabela de subscriptions
    const user1InBilling = billingData.subscriptions.find((s) => s.userId === user1Id);
    // User 2 (assinante real) deve aparecer
    const user2InBilling = billingData.subscriptions.find((s) => s.userId === user2Id);

    if (!user1InBilling && user2InBilling) {
      console.log('  ✅ Sucesso: Manual Pro não cria receita nem registros na listagem de assinaturas pagas.');
      passedCount++;
    } else {
      throw new Error('Falha no Teste 10: Billing contém dados inconsistentes');
    }

    console.log('\n====================================================');
    console.log(`🎉 TODOS OS ${passedCount}/${totalTests} TESTES DE PRO MANUAL FORAM CONCLUÍDOS COM SUCESSO!`);
    console.log('====================================================');

    // Cleanup test users
    await client.query('DELETE FROM users WHERE id IN ($1, $2, $3)', [adminId, user1Id, user2Id]);
  } finally {
    client.release();
  }
}

runManualProTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ ERRO NO TESTE DE PRO MANUAL:', err);
    process.exit(1);
  });
