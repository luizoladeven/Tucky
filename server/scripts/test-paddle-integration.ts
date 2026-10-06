import 'dotenv/config';
import crypto from 'crypto';
import { db } from '../db.js';
import { getUserEntitlement } from '../services/billingService.js';
import {
  verifyAndProcessPaddleWebhook,
  verifyPaddleWebhookSignature,
  PADDLE_PRICES,
  resolvePaddlePlanFromPriceId,
} from '../services/paddleBillingService.js';

const TEST_SECRET = 'pws_test_secret_1234567890abcdef';

function createSignedPaddleRequest(payloadObj: any, secret: string = TEST_SECRET) {
  const payloadStr = JSON.stringify(payloadObj);
  const timestamp = Math.floor(Date.now() / 1000);
  const signedPayload = `${timestamp}:${payloadStr}`;
  const h1 = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
  const signatureHeader = `ts=${timestamp};h1=${h1}`;

  return {
    rawBody: payloadStr,
    headers: {
      'paddle-signature': signatureHeader,
    },
  };
}

async function runPaddleTestSuite() {
  console.log('====================================================');
  console.log('🚀 INICIANDO BATERIA DE TESTES - PADDLE BILLING FASE 1');
  console.log('====================================================');

  process.env.PADDLE_WEBHOOK_SECRET = TEST_SECRET;

  const testUserAId = `test_pad_a_${Date.now()}`;
  const testUserBId = `test_pad_b_${Date.now()}`;

  const client = await db.connect();

  try {
    // 0. Setup test users in Neon
    console.log('-> Criando usuários de teste para Paddle no Neon...');
    await client.query(
      `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
       VALUES 
        ($1, $2, 'hash', 'Paddle Test User A', 'user', 'active', NOW(), NOW()),
        ($3, $4, 'hash', 'Paddle Test User B', 'user', 'active', NOW(), NOW())
       ON CONFLICT (id) DO NOTHING`,
      [testUserAId, `test_pad_a_${Date.now()}@tucky.test`, testUserBId, `test_pad_b_${Date.now()}@tucky.test`]
    );

    await client.query(
      `INSERT INTO settings (user_id, is_pro)
       VALUES ($1, FALSE), ($2, FALSE)
       ON CONFLICT (user_id) DO UPDATE SET is_pro = FALSE`,
      [testUserAId, testUserBId]
    );

    let passedTests = 0;
    const totalTests = 15;

    // Test 1: Paddle signature verification helper
    console.log('\n[1/15] Teste: Validação de assinatura Paddle...');
    const sampleBody = JSON.stringify({ event_type: 'test' });
    const signedReq = createSignedPaddleRequest({ event_type: 'test' }, TEST_SECRET);
    const isValidSig = verifyPaddleWebhookSignature(signedReq.rawBody, signedReq.headers['paddle-signature'], TEST_SECRET);
    if (isValidSig) {
      console.log('  ✅ Sucesso: Assinatura Paddle verificada corretamente.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 1: Assinatura Paddle inválida');
    }

    // Test 2: Webhook válido subscription.created
    console.log('\n[2/15] Teste: Webhook subscription.created...');
    const subIdA = `sub_paddle_${Date.now()}`;
    const req2 = createSignedPaddleRequest({
      event_id: `evt_pad_cr_${Date.now()}`,
      event_type: 'subscription.created',
      data: {
        id: subIdA,
        customer_id: `ctm_${testUserAId}`,
        status: 'active',
        items: [{ price: { id: PADDLE_PRICES.MONTHLY_ID } }],
        custom_data: { user_id: testUserAId },
        current_billing_period: {
          starts_at: new Date().toISOString(),
          ends_at: new Date(Date.now() + 30 * 86400000).toISOString(),
        },
      },
    });
    const res2 = await verifyAndProcessPaddleWebhook(req2.rawBody, req2.headers);
    const ent2 = await getUserEntitlement(testUserAId);
    if (res2.success && ent2.isPro === true && ent2.provider === 'paddle') {
      console.log('  ✅ Sucesso: subscription.created processado e Pro ativado via Paddle.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 2: ${JSON.stringify(ent2)}`);
    }

    // Test 3: Webhook inválido -> 401/Rejeição
    console.log('\n[3/15] Teste: Webhook com assinatura Paddle inválida...');
    try {
      const invalidHeaders = { 'paddle-signature': 'ts=123;h1=invalidhash' };
      await verifyAndProcessPaddleWebhook(req2.rawBody, invalidHeaders);
      throw new Error('Falha: Deveria rejeitar assinatura inválida');
    } catch (err: any) {
      if (err.message.includes('Invalid webhook signature') || err.message.includes('signature')) {
        console.log('  ✅ Sucesso: Webhook rejeitado por assinatura inválida.');
        passedTests++;
      } else {
        throw err;
      }
    }

    // Test 4: Webhook duplicado (Idempotência)
    console.log('\n[4/15] Teste: Evento duplicado Paddle (Idempotência)...');
    const res4 = await verifyAndProcessPaddleWebhook(req2.rawBody, req2.headers);
    if (res4.success && res4.duplicate === true) {
      console.log('  ✅ Sucesso: Evento duplicado do Paddle detectado e ignorado.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 4: ${JSON.stringify(res4)}`);
    }

    // Test 5: subscription.updated
    console.log('\n[5/15] Teste: subscription.updated...');
    const req5 = createSignedPaddleRequest({
      event_id: `evt_pad_up_${Date.now()}`,
      event_type: 'subscription.updated',
      data: {
        id: subIdA,
        customer_id: `ctm_${testUserAId}`,
        status: 'active',
        items: [{ price: { id: PADDLE_PRICES.ANNUAL_ID } }],
        custom_data: { user_id: testUserAId },
        current_billing_period: {
          starts_at: new Date().toISOString(),
          ends_at: new Date(Date.now() + 365 * 86400000).toISOString(),
        },
      },
    });
    const res5 = await verifyAndProcessPaddleWebhook(req5.rawBody, req5.headers);
    const ent5 = await getUserEntitlement(testUserAId);
    if (res5.success && ent5.plan === 'annual') {
      console.log('  ✅ Sucesso: subscription.updated atualizou plano para annual.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 5: ${JSON.stringify(ent5)}`);
    }

    // Test 6: subscription.canceled
    console.log('\n[6/15] Teste: subscription.canceled...');
    const req6 = createSignedPaddleRequest({
      event_id: `evt_pad_can_${Date.now()}`,
      event_type: 'subscription.canceled',
      data: {
        id: subIdA,
        customer_id: `ctm_${testUserAId}`,
        status: 'canceled',
        canceled_at: new Date().toISOString(),
        current_billing_period: {
          ends_at: new Date(Date.now() + 5 * 86400000).toISOString(),
        },
        custom_data: { user_id: testUserAId },
      },
    });
    await verifyAndProcessPaddleWebhook(req6.rawBody, req6.headers);
    const ent6 = await getUserEntitlement(testUserAId);
    if (ent6.isPro === true && ent6.status === 'canceled') {
      console.log('  ✅ Sucesso: subscription.canceled mantém Pro ativo até o fim do período.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 6: ${JSON.stringify(ent6)}`);
    }

    // Test 7: Pagamento falho / past_due
    console.log('\n[7/15] Teste: subscription.past_due...');
    const req7 = createSignedPaddleRequest({
      event_id: `evt_pad_pd_${Date.now()}`,
      event_type: 'subscription.past_due',
      data: {
        id: subIdA,
        customer_id: `ctm_${testUserAId}`,
        status: 'past_due',
        custom_data: { user_id: testUserAId },
      },
    });
    await verifyAndProcessPaddleWebhook(req7.rawBody, req7.headers);
    const ent7 = await getUserEntitlement(testUserAId);
    if (ent7.status === 'past_due') {
      console.log('  ✅ Sucesso: past_due registrado corretamente.');
      passedTests++;
    } else {
      throw new Error(`Falha no Teste 7: ${JSON.stringify(ent7)}`);
    }

    // Test 8: Mapeamento de preço mensal/anual
    console.log('\n[8/15] Teste: Resolução de Price ID Paddle...');
    const resolvedMonthly = resolvePaddlePlanFromPriceId(PADDLE_PRICES.MONTHLY_ID);
    const resolvedAnnual = resolvePaddlePlanFromPriceId(PADDLE_PRICES.ANNUAL_ID);
    if (resolvedMonthly === 'monthly' && resolvedAnnual === 'annual') {
      console.log('  ✅ Sucesso: Price IDs mapeados corretamente.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 8');
    }

    // Test 9: Usuário inexistente
    console.log('\n[9/15] Teste: Webhook com usuário inexistente...');
    const req9 = createSignedPaddleRequest({
      event_id: `evt_pad_ghost_${Date.now()}`,
      event_type: 'subscription.created',
      data: {
        id: `sub_ghost_${Date.now()}`,
        status: 'active',
        custom_data: { user_id: 'ghost_usr_9999' },
      },
    });
    const res9 = await verifyAndProcessPaddleWebhook(req9.rawBody, req9.headers);
    if (res9.success && res9.message.includes('no matching Tucky user')) {
      console.log('  ✅ Sucesso: Usuário inexistente tratado com segurança.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 9');
    }

    // Test 10: Isolamento entre usuários (User A Pro, User B Free)
    console.log('\n[10/15] Teste: Isolamento entre usuários...');
    const entA = await getUserEntitlement(testUserAId);
    const entB = await getUserEntitlement(testUserBId);
    if (entA.isPro === true && entB.isPro === false) {
      console.log('  ✅ Sucesso: Isolamento validado.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 10');
    }

    // Test 11: Proteção contra spoofing de is_pro em settings
    console.log('\n[11/15] Teste: Proteção contra spoofing em settings...');
    await db.updateSettings(testUserBId, { isPro: true, theme: 'dark' });
    const entBAfter = await getUserEntitlement(testUserBId);
    if (entBAfter.isPro === false) {
      console.log('  ✅ Sucesso: Tentativa de spoofing de is_pro bloqueada pelo entitlement central.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 11');
    }

    // Test 12: /api/billing/me compatibilidade
    console.log('\n[12/15] Teste: Retorno de entitlement compatível...');
    if (entA.plan && entA.provider === 'paddle' && entA.status) {
      console.log('  ✅ Sucesso: Entitlement compatível com /api/billing/me.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 12');
    }

    // Test 13: Transação concluída transaction.completed
    console.log('\n[13/15] Teste: transaction.completed...');
    const subIdA2 = `sub_paddle_txn_${Date.now()}`;
    const req13 = createSignedPaddleRequest({
      event_id: `evt_pad_txn_${Date.now()}`,
      event_type: 'transaction.completed',
      data: {
        id: `txn_${Date.now()}`,
        subscription_id: subIdA2,
        customer_id: `ctm_${testUserAId}`,
        status: 'completed',
        items: [{ price: { id: PADDLE_PRICES.MONTHLY_ID } }],
        custom_data: { user_id: testUserAId },
        totals: { total: 1399 },
        currency_code: 'usd',
      },
    });
    const res13 = await verifyAndProcessPaddleWebhook(req13.rawBody, req13.headers);
    if (res13.success) {
      console.log('  ✅ Sucesso: transaction.completed processado com sucesso.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 13');
    }

    // Test 14: Auditoria de billing gravada
    console.log('\n[14/15] Teste: Verificação de logs de auditoria Paddle...');
    const auditRes = await client.query(
      "SELECT * FROM admin_audit_logs WHERE action LIKE 'PADDLE_%' LIMIT 5"
    );
    if (auditRes.rows.length > 0) {
      console.log('  ✅ Sucesso: Eventos Paddle registrados em admin_audit_logs.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 14');
    }

    // Test 15: Convivência com Polar (Polar inalterado)
    console.log('\n[15/15] Teste: Preservação da arquitetura Polar...');
    const polarCheck = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_name = 'polar_webhook_events'"
    );
    if (polarCheck.rows.length > 0) {
      console.log('  ✅ Sucesso: Tabela polar_webhook_events preservada intacta.');
      passedTests++;
    } else {
      throw new Error('Falha no Teste 15');
    }

    console.log('\n====================================================');
    console.log(`🎉 TODOS OS ${passedTests}/${totalTests} TESTES DO PADDLE FORAM CONCLUÍDOS COM SUCESSO!`);
    console.log('====================================================');

    // Cleanup
    await client.query('DELETE FROM users WHERE id IN ($1, $2)', [testUserAId, testUserBId]);
  } finally {
    client.release();
  }
}

runPaddleTestSuite()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('❌ ERRO NOS TESTES DO PADDLE:', err);
    process.exit(1);
  });
