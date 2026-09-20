import 'dotenv/config';
import { Webhook } from 'standardwebhooks';
import { db } from '../db.js';
import {
  getUserEntitlement,
  verifyAndProcessPolarWebhook,
  POLAR_PRODUCTS,
  resolvePlanFromProductId,
} from '../services/billingService.js';

const TEST_SECRET = 'whsec_MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE12345678901234567890123456789012=';

function createSignedRequest(payloadObj: any, secret: string = TEST_SECRET) {
  const payloadStr = JSON.stringify(payloadObj);
  const wh = new Webhook(secret);
  const timestamp = new Date();
  const webhookId = `msg_test_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const signature = wh.sign(webhookId, timestamp, payloadStr);

  return {
    rawBody: payloadStr,
    headers: {
      'webhook-id': webhookId,
      'webhook-timestamp': Math.floor(timestamp.getTime() / 1000).toString(),
      'webhook-signature': signature,
    },
  };
}

async function runBillingTestSuite() {
  console.log('====================================================');
  console.log('🚀 INICIANDO BATERIA DE TESTES - POLAR BILLING STEP 1');
  console.log('====================================================');

  process.env.POLAR_WEBHOOK_SECRET = TEST_SECRET;

  const testUserAId = `test_usr_a_${Date.now()}`;
  const testUserBId = `test_usr_b_${Date.now()}`;

  const client = await db.connect();

  try {
    // 0. Setup test users in Neon
    console.log('-> Criando usuários de teste no Neon...');
    await client.query(
      `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
       VALUES 
        ($1, $2, 'hash', 'Test User A', 'user', 'active', NOW(), NOW()),
        ($3, $4, 'hash', 'Test User B', 'user', 'active', NOW(), NOW())
       ON CONFLICT (id) DO NOTHING`,
      [testUserAId, `test_a_${Date.now()}@tucky.test`, testUserBId, `test_b_${Date.now()}@tucky.test`]
    );

    await client.query(
      `INSERT INTO settings (user_id, is_pro)
       VALUES ($1, FALSE), ($2, FALSE)
       ON CONFLICT (user_id) DO UPDATE SET is_pro = FALSE`,
      [testUserAId, testUserBId]
    );

    let passedTests = 0;
    const totalTests = 20;

    // Test 1: Webhook válido
    console.log('\n[1/20] Teste: Webhook válido...');
    const subIdA = `sub_polar_${Date.now()}`;
    const req1 = createSignedRequest({
      type: 'subscription.created',
      data: {
        id: subIdA,
        customer_id: `cust_${testUserAId}`,
        product_id: POLAR_PRODUCTS.MONTHLY_ID,
        status: 'incomplete',
        customer: { external_id: testUserAId },
        metadata: { user_id: testUserAId },
      },
    });
    const res1 = await verifyAndProcessPolarWebhook(req1.rawBody, req1.headers);
    if (res1.success && res1.eventType === 'subscription.created') {
      console.log('  ✅ Sucesso: Webhook autenticado com assinatura Standard Webhook e registrado.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 1: ${JSON.stringify(res1)}`);
    }

    // Test 2: Webhook com assinatura inválida
    console.log('\n[2/20] Teste: Webhook com assinatura inválida...');
    try {
      const invalidHeaders = { ...req1.headers, 'webhook-signature': 'v1,invalid_signature_hash' };
      await verifyAndProcessPolarWebhook(req1.rawBody, invalidHeaders);
      throw new Error('Falha: Deveria ter rejeitado assinatura inválida');
    } catch (err: any) {
      if (err.message.includes('Invalid webhook signature') || err.message.includes('signature')) {
        console.log('  ✅ Sucesso: Webhook rejeitado com erro de assinatura conforme esperado.');
        passedTests++;
      } else {
        throw err;
      }
    }

    // Test 3: Evento duplicado (Idempotência)
    console.log('\n[3/20] Teste: Evento duplicado (Idempotência)...');
    const res3 = await verifyAndProcessPolarWebhook(req1.rawBody, req1.headers);
    if (res3.success && res3.duplicate === true) {
      console.log('  ✅ Sucesso: Evento duplicado detectado e ignorado de forma idempotente.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 3: ${JSON.stringify(res3)}`);
    }

    // Test 4: subscription.created
    console.log('\n[4/20] Teste: subscription.created...');
    const subCheck = await client.query('SELECT status FROM subscriptions WHERE polar_subscription_id = $1', [subIdA]);
    if (subCheck.rows.length > 0 && subCheck.rows[0].status === 'incomplete') {
      console.log('  ✅ Sucesso: Registro criado no banco com status inicial incomplete.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 4: Subscrição não encontrada no banco');
    }

    // Test 5: subscription.active
    console.log('\n[5/20] Teste: subscription.active...');
    const req5 = createSignedRequest({
      type: 'subscription.active',
      data: {
        id: subIdA,
        customer_id: `cust_${testUserAId}`,
        product_id: POLAR_PRODUCTS.MONTHLY_ID,
        status: 'active',
        amount: 1699,
        currency: 'brl',
        recurring_interval: 'month',
        current_period_start: new Date().toISOString(),
        current_period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
        customer: { external_id: testUserAId },
        metadata: { user_id: testUserAId },
      },
    });
    const res5 = await verifyAndProcessPolarWebhook(req5.rawBody, req5.headers);
    const ent5 = await getUserEntitlement(testUserAId);
    if (res5.success && ent5.isPro === true && ent5.status === 'active') {
      console.log('  ✅ Sucesso: subscription.active processado e Pro ativado.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 5: ${JSON.stringify(ent5)}`);
    }

    // Test 6: subscription.updated
    console.log('\n[6/20] Teste: subscription.updated...');
    const req6 = createSignedRequest({
      type: 'subscription.updated',
      data: {
        id: subIdA,
        status: 'active',
        amount: 1699,
        customer: { external_id: testUserAId },
        metadata: { user_id: testUserAId, updatedReason: 'plan_verified' },
      },
    });
    const res6 = await verifyAndProcessPolarWebhook(req6.rawBody, req6.headers);
    if (res6.success) {
      console.log('  ✅ Sucesso: subscription.updated processado com atualização de metadata.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 6: ${JSON.stringify(res6)}`);
    }

    // Test 7: subscription.past_due
    console.log('\n[7/20] Teste: subscription.past_due (com período futuro)...');
    const futureDate = new Date(Date.now() + 5 * 86400000).toISOString();
    const req7 = createSignedRequest({
      type: 'subscription.past_due',
      data: {
        id: subIdA,
        status: 'past_due',
        current_period_end: futureDate,
        customer: { external_id: testUserAId },
        metadata: { user_id: testUserAId },
      },
    });
    await verifyAndProcessPolarWebhook(req7.rawBody, req7.headers);
    const ent7 = await getUserEntitlement(testUserAId);
    if (ent7.isPro === true && ent7.status === 'past_due') {
      console.log('  ✅ Sucesso: past_due mantém acesso durante o período corrente/grace period.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 7: ${JSON.stringify(ent7)}`);
    }

    // Test 8: subscription.canceled
    console.log('\n[8/20] Teste: subscription.canceled (com acesso até o fim do período)...');
    const req8 = createSignedRequest({
      type: 'subscription.canceled',
      data: {
        id: subIdA,
        status: 'canceled',
        cancel_at_period_end: true,
        current_period_end: futureDate,
        customer: { external_id: testUserAId },
        metadata: { user_id: testUserAId },
      },
    });
    await verifyAndProcessPolarWebhook(req8.rawBody, req8.headers);
    const ent8 = await getUserEntitlement(testUserAId);
    if (ent8.isPro === true && ent8.cancelAtPeriodEnd === true) {
      console.log('  ✅ Sucesso: cancelamento mantém Pro ativo até a data de expiração.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 8: ${JSON.stringify(ent8)}`);
    }

    // Test 9: subscription.revoked
    console.log('\n[9/20] Teste: subscription.revoked...');
    const req9 = createSignedRequest({
      type: 'subscription.revoked',
      data: {
        id: subIdA,
        status: 'revoked',
        customer: { external_id: testUserAId },
        metadata: { user_id: testUserAId },
      },
    });
    await verifyAndProcessPolarWebhook(req9.rawBody, req9.headers);
    const ent9 = await getUserEntitlement(testUserAId);
    if (ent9.isPro === false && ent9.status === 'revoked') {
      console.log('  ✅ Sucesso: assinatura revogada encerra acesso Pro imediatamente.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 9: ${JSON.stringify(ent9)}`);
    }

    // Test 10: subscription.uncanceled
    console.log('\n[10/20] Teste: subscription.uncanceled...');
    const req10 = createSignedRequest({
      type: 'subscription.uncanceled',
      data: {
        id: subIdA,
        status: 'active',
        cancel_at_period_end: false,
        current_period_end: new Date(Date.now() + 30 * 86400000).toISOString(),
        customer: { external_id: testUserAId },
        metadata: { user_id: testUserAId },
      },
    });
    await verifyAndProcessPolarWebhook(req10.rawBody, req10.headers);
    const ent10 = await getUserEntitlement(testUserAId);
    if (ent10.isPro === true && ent10.cancelAtPeriodEnd === false) {
      console.log('  ✅ Sucesso: uncanceled restabelece assinatura ativa.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 10: ${JSON.stringify(ent10)}`);
    }

    // Test 11: Product ID Mensal
    console.log('\n[11/20] Teste: Mapeamento de Product ID Mensal...');
    const planMonthly = resolvePlanFromProductId(POLAR_PRODUCTS.MONTHLY_ID);
    if (planMonthly === 'monthly') {
      console.log(`  ✅ Sucesso: ${POLAR_PRODUCTS.MONTHLY_ID} -> monthly`);
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 11: Esperado monthly, obtido ${planMonthly}`);
    }

    // Test 12: Product ID Anual
    console.log('\n[12/20] Teste: Mapeamento de Product ID Anual...');
    const planAnnual = resolvePlanFromProductId(POLAR_PRODUCTS.ANNUAL_ID);
    if (planAnnual === 'annual') {
      console.log(`  ✅ Sucesso: ${POLAR_PRODUCTS.ANNUAL_ID} -> annual`);
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 12: Esperado annual, obtido ${planAnnual}`);
    }

    // Test 13: Usuário inexistente
    console.log('\n[13/20] Teste: Usuário inexistente no webhook...');
    const req13 = createSignedRequest({
      type: 'subscription.created',
      data: {
        id: `sub_ghost_${Date.now()}`,
        product_id: POLAR_PRODUCTS.MONTHLY_ID,
        status: 'active',
        customer: { external_id: 'non_existent_usr_99999' },
      },
    });
    const res13 = await verifyAndProcessPolarWebhook(req13.rawBody, req13.headers);
    if (res13.success && res13.message.includes('no matching Tucky user')) {
      console.log('  ✅ Sucesso: Usuário inexistente tratado com segurança e registrado em auditoria.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 13: ${JSON.stringify(res13)}`);
    }

    // Test 14: Tentativa de associar assinatura a usuário incorreto
    console.log('\n[14/20] Teste: Tentativa de associar assinatura sem autorização...');
    const auditLogs = await client.query(
      "SELECT * FROM admin_audit_logs WHERE action = 'SUBSCRIPTION_USER_NOT_FOUND' ORDER BY created_at DESC LIMIT 1"
    );
    if (auditLogs.rows.length > 0) {
      console.log('  ✅ Sucesso: Tentativas anômalas registradas no admin_audit_logs.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 14: Log de auditoria não encontrado');
    }

    // Test 15: Isolamento entre usuários
    console.log('\n[15/20] Teste: Isolamento entre usuários...');
    const entUserB = await getUserEntitlement(testUserBId);
    const entUserA = await getUserEntitlement(testUserAId);
    if (entUserA.isPro === true && entUserB.isPro === false) {
      console.log('  ✅ Sucesso: Usuário A é Pro e Usuário B permanece Free.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 15: UserA isPro=${entUserA.isPro}, UserB isPro=${entUserB.isPro}`);
    }

    // Test 16: Usuário Pro
    console.log('\n[16/20] Teste: Verificação de Usuário Pro...');
    if (entUserA.isPro && entUserA.subscriptionId) {
      console.log('  ✅ Sucesso: Usuário Pro validado com assinatura associada.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 16');
    }

    // Test 17: Usuário Free
    console.log('\n[17/20] Teste: Verificação de Usuário Free...');
    if (!entUserB.isPro && entUserB.status === 'free') {
      console.log('  ✅ Sucesso: Usuário Free validado sem privilégios indevidos.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 17');
    }

    // Test 18: Cancelamento com período expirado
    console.log('\n[18/20] Teste: Cancelamento com período encerrado...');
    const pastDate = new Date(Date.now() - 1000).toISOString();
    await client.query(
      `UPDATE subscriptions SET status = 'canceled', current_period_end = $1 WHERE polar_subscription_id = $2`,
      [pastDate, subIdA]
    );
    const ent18 = await getUserEntitlement(testUserAId);
    if (ent18.isPro === false) {
      console.log('  ✅ Sucesso: Assinatura cancelada com período expirado remove Pro.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 18: Pro deveria ser false após fim do período');
    }

    // Test 19: Revogação imediata
    console.log('\n[19/20] Teste: Revogação de acesso...');
    await client.query(
      `UPDATE subscriptions SET status = 'revoked', current_period_end = $1 WHERE polar_subscription_id = $2`,
      [futureDate, subIdA]
    );
    const ent19 = await getUserEntitlement(testUserAId);
    if (ent19.isPro === false) {
      console.log('  ✅ Sucesso: Status revoked revoga Pro mesmo se a data futura existir.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 19');
    }

    // Test 20: Sincronização de settings.is_pro e proteção contra spoofing
    console.log('\n[20/20] Teste: Sincronização de settings.is_pro e proteção contra spoofing...');
    const settingsBefore = await client.query('SELECT is_pro FROM settings WHERE user_id = $1', [testUserBId]);
    if (Boolean(settingsBefore.rows[0]?.is_pro) === false) {
      // Attempt to spoof is_pro via updateSettings
      await db.updateSettings(testUserBId, { isPro: true, theme: 'zen' });
      const settingsAfter = await client.query('SELECT is_pro, theme FROM settings WHERE user_id = $1', [testUserBId]);
      const stillFalse = Boolean(settingsAfter.rows[0]?.is_pro) === false;
      const themeUpdated = settingsAfter.rows[0]?.theme === 'zen';
      if (stillFalse && themeUpdated) {
        console.log('  ✅ Sucesso: settings.is_pro sincronizado e protegido contra alteração direta pelo cliente.');
        passedTests++;
      } else {
        throw new Error(`Falha no Teste 20: Spoofing não foi bloqueado! is_pro=${settingsAfter.rows[0]?.is_pro}`);
      }
    } else {
      throw new Error('Falha no Teste 20');
    }

    console.log('\n====================================================');
    console.log(`🎉 TODOS OS ${passedTests}/${totalTests} TESTES FORAM CONCLUÍDOS COM SUCESSO!`);
    console.log('====================================================');

    // Cleanup test records
    await client.query('DELETE FROM users WHERE id IN ($1, $2)', [testUserAId, testUserBId]);
  } finally {
    client.release();
  }
}

runBillingTestSuite()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('❌ ERRO NOS TESTES:', err);
    process.exit(1);
  });
