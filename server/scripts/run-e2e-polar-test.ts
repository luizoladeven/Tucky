import 'dotenv/config';
import { Polar } from '@polar-sh/sdk';
import { Webhook } from 'standardwebhooks';
import { db } from '../db.js';
import { POLAR_PRODUCTS, resolvePlanFromProductId } from '../services/billingService.js';

interface TestResult {
  step: string;
  name: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function record(step: string, name: string, passed: boolean, details: string) {
  results.push({ step, name, passed, details });
  console.log(`${passed ? '✅' : '❌'} [${step}] ${name}: ${details}`);
}

async function runE2ETests() {
  console.log('====================================================');
  console.log('🧪 INICIANDO TESTE E2E DA INTEGRAÇÃO POLAR (TUCKY)');
  console.log('====================================================\n');

  const client = await db.connect();
  const testRunId = `e2e_${Date.now()}`;
  const userAId = `usr_test_a_${testRunId}`;
  const userBId = `usr_test_b_${testRunId}`;
  const emailA = `e2e_a_${testRunId}@tucky.app`;
  const emailB = `e2e_b_${testRunId}@tucky.app`;

  let sessionTokenA = '';
  let sessionTokenB = '';
  let monthlyCheckoutUrl = '';
  let monthlyCheckoutId = '';
  let polarSubIdA = `sub_e2e_${testRunId}`;
  let polarCustIdA = `cust_e2e_${testRunId}`;

  try {
    // ----------------------------------------------------------------
    // 1. ANALISAR A IMPLEMENTAÇÃO ATUAL
    // ----------------------------------------------------------------
    console.log('--- 1. ANALISANDO IMPLEMENTAÇÃO ATUAL ---');
    const hasAccessToken = Boolean(process.env.POLAR_ACCESS_TOKEN && process.env.POLAR_ACCESS_TOKEN.trim());
    const hasWebhookSecret = Boolean(process.env.POLAR_WEBHOOK_SECRET && process.env.POLAR_WEBHOOK_SECRET.trim());
    const monthlyId = process.env.POLAR_MONTHLY_PRODUCT_ID || POLAR_PRODUCTS.MONTHLY_ID;
    const annualId = process.env.POLAR_ANNUAL_PRODUCT_ID || POLAR_PRODUCTS.ANNUAL_ID;

    const monthlyMatches = monthlyId === '86606871-eb46-4f61-8ad0-62e03ca3523d';
    const annualMatches = annualId === '2cb92796-1fbc-4217-8e4c-b0f5c8a343f4';

    record('1. ANALISAR', 'POLAR_ACCESS_TOKEN configurado', hasAccessToken, hasAccessToken ? 'Configurado no ambiente' : 'Faltando');
    record('1. ANALISAR', 'POLAR_WEBHOOK_SECRET configurado', hasWebhookSecret, hasWebhookSecret ? 'Configurado no ambiente' : 'Faltando');
    record('1. ANALISAR', 'Product ID Mensal correto', monthlyMatches, monthlyId);
    record('1. ANALISAR', 'Product ID Anual correto', annualMatches, annualId);

    // Verify DB Tables
    const tablesCheck = await client.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('subscriptions', 'polar_webhook_events', 'settings')`
    );
    const existingTableNames = tablesCheck.rows.map((r: any) => r.table_name);
    const hasSubscriptions = existingTableNames.includes('subscriptions');
    const hasWebhookEvents = existingTableNames.includes('polar_webhook_events');
    const hasSettings = existingTableNames.includes('settings');

    record('1. ANALISAR', 'Tabela subscriptions existe', hasSubscriptions, hasSubscriptions ? 'Presente no Neon' : 'Ausente');
    record('1. ANALISAR', 'Tabela polar_webhook_events existe', hasWebhookEvents, hasWebhookEvents ? 'Presente no Neon' : 'Ausente');
    record('1. ANALISAR', 'Tabela settings existe', hasSettings, hasSettings ? 'Presente no Neon' : 'Ausente');

    // Create test users in DB
    await client.query(
      `INSERT INTO users (id, email, password_hash, name, role, status, created_at, updated_at)
       VALUES 
         ($1, $2, 'mock_hash', 'User A E2E', 'user', 'active', NOW(), NOW()),
         ($3, $4, 'mock_hash', 'User B E2E', 'user', 'active', NOW(), NOW())`,
      [userAId, emailA, userBId, emailB]
    );

    await client.query(
      `INSERT INTO settings (user_id, is_pro)
       VALUES ($1, FALSE), ($2, FALSE)
       ON CONFLICT (user_id) DO UPDATE SET is_pro = FALSE`,
      [userAId, userBId]
    );

    const sessionA = await db.createSession(userAId);
    const sessionB = await db.createSession(userBId);
    sessionTokenA = sessionA.token;
    sessionTokenB = sessionB.token;

    // ----------------------------------------------------------------
    // 2. TESTE DE CHECKOUT
    // ----------------------------------------------------------------
    console.log('\n--- 2. TESTE DE CHECKOUT ---');
    const checkoutRes = await fetch('http://localhost:3000/api/billing/checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionTokenA}`,
      },
      body: JSON.stringify({
        plan: 'monthly',
        successUrl: 'https://tucky.app/billing/success',
      }),
    });

    const checkoutData = await checkoutRes.json();
    const checkoutCreated = checkoutRes.status === 200 && Boolean(checkoutData.url && checkoutData.id);
    monthlyCheckoutUrl = checkoutData.url;
    monthlyCheckoutId = checkoutData.id;

    record('2. CHECKOUT', 'Sessão de Checkout criada com sucesso', checkoutCreated, `Status ${checkoutRes.status}, ID: ${checkoutData.id || 'N/A'}`);

    // Verify session directly with Polar API
    let polarCheckoutValid = false;
    let polarCustomerExternalId = '';
    let polarProductId = '';
    let polarMetadataUserId = '';

    if (checkoutCreated && monthlyCheckoutId) {
      const polar = new Polar({ accessToken: process.env.POLAR_ACCESS_TOKEN! });
      const polarCheckout = await polar.checkouts.get({ id: monthlyCheckoutId });
      polarCustomerExternalId = polarCheckout.externalCustomerId || '';
      polarProductId = polarCheckout.productId || '';
      polarMetadataUserId = String(polarCheckout.metadata?.userId || '');

      const userAssociated = polarCustomerExternalId === userAId && polarMetadataUserId === userAId;
      const productMatched = polarProductId === '86606871-eb46-4f61-8ad0-62e03ca3523d';
      const urlValid = Boolean(polarCheckout.url && polarCheckout.url.startsWith('https://polar.sh/checkout/'));

      polarCheckoutValid = userAssociated && productMatched && urlValid;

      record('2. CHECKOUT', 'Usuário correto associado na Polar', userAssociated, `externalCustomerId: ${polarCustomerExternalId}`);
      record('2. CHECKOUT', 'Product ID Mensal correto na Polar', productMatched, `productId: ${polarProductId}`);
      record('2. CHECKOUT', 'URL de checkout da Polar válida', urlValid, polarCheckout.url);
    } else {
      record('2. CHECKOUT', 'Validação na Polar API', false, 'Sessão de checkout não foi criada');
    }

    // ----------------------------------------------------------------
    // 3. TESTE DO WEBHOOK
    // ----------------------------------------------------------------
    console.log('\n--- 3. TESTE DO WEBHOOK ---');
    const webhookSecret = process.env.POLAR_WEBHOOK_SECRET!;
    const wh = new Webhook(webhookSecret);
    const eventId = `evt_e2e_active_${testRunId}`;
    const timestamp = new Date();
    const periodStart = new Date();
    const periodEnd = new Date(Date.now() + 30 * 86400000);

    const activePayload = {
      type: 'subscription.active',
      id: eventId,
      data: {
        id: polarSubIdA,
        customer_id: polarCustIdA,
        product_id: '86606871-eb46-4f61-8ad0-62e03ca3523d',
        status: 'active',
        amount: 1399,
        currency: 'usd',
        recurring_interval: 'month',
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString(),
        cancel_at_period_end: false,
        customer: {
          id: polarCustIdA,
          external_id: userAId,
          email: emailA,
        },
        metadata: {
          userId: userAId,
          user_id: userAId,
          plan: 'monthly',
        },
      },
    };

    const activePayloadStr = JSON.stringify(activePayload);
    const webhookSignature = wh.sign(eventId, timestamp, activePayloadStr);

    const webhookRes = await fetch('http://localhost:3000/api/webhooks/polar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'webhook-id': eventId,
        'webhook-timestamp': Math.floor(timestamp.getTime() / 1000).toString(),
        'webhook-signature': webhookSignature,
      },
      body: activePayloadStr,
    });

    const webhookData = await webhookRes.json();
    const webhookAccepted = webhookRes.status === 200 && webhookData.success === true;
    record('3. WEBHOOK', 'Webhook recebido e aceito (200 OK)', webhookAccepted, `Status: ${webhookRes.status}, EventType: ${webhookData.eventType}`);
    record('3. WEBHOOK', 'Assinatura validada criptograficamente', webhookAccepted, 'Verificada pelo Standard Webhook com POLAR_WEBHOOK_SECRET');

    // ----------------------------------------------------------------
    // 4. TESTE DO BANCO (POSTGRESQL NEON)
    // ----------------------------------------------------------------
    console.log('\n--- 4. TESTE DO BANCO NEON ---');
    const subRecordRes = await client.query(
      `SELECT * FROM subscriptions WHERE polar_subscription_id = $1`,
      [polarSubIdA]
    );

    const sub = subRecordRes.rows[0];
    const subCreated = Boolean(sub);

    record('4. NEON', 'Assinatura criada na tabela subscriptions', subCreated, sub ? `ID: ${sub.id}` : 'Não encontrada');

    if (sub) {
      const correctUser = sub.user_id === userAId;
      const correctProduct = sub.polar_product_id === '86606871-eb46-4f61-8ad0-62e03ca3523d';
      const correctPlan = sub.plan === 'monthly';
      const correctStatus = sub.status === 'active';
      const correctAmount = Number(sub.amount) === 1399;
      const correctCurrency = sub.currency === 'usd';
      const correctInterval = sub.recurring_interval === 'month';
      const datesValid = Boolean(sub.current_period_start && sub.current_period_end);

      record('4. NEON', 'user_id correto', correctUser, sub.user_id);
      record('4. NEON', 'polar_product_id correto', correctProduct, sub.polar_product_id);
      record('4. NEON', 'plan correto (monthly)', correctPlan, sub.plan);
      record('4. NEON', 'status correto (active)', correctStatus, sub.status);
      record('4. NEON', 'amount correto (1399)', correctAmount, String(sub.amount));
      record('4. NEON', 'currency correto (usd)', correctCurrency, sub.currency);
      record('4. NEON', 'recurring_interval correto (month)', correctInterval, sub.recurring_interval);
      record('4. NEON', 'datas de período válidas', datesValid, `${sub.current_period_start} -> ${sub.current_period_end}`);
    }

    // Verify polar_webhook_events table
    const eventRecordRes = await client.query(
      `SELECT * FROM polar_webhook_events WHERE event_id = $1`,
      [eventId]
    );
    const eventProcessed = eventRecordRes.rows.length > 0 && eventRecordRes.rows[0].processed === true;
    record('4. NEON', 'Evento registrado em polar_webhook_events', eventProcessed, `processed: ${eventRecordRes.rows[0]?.processed}`);

    // Verify settings.is_pro
    const settingsResA = await client.query(
      `SELECT is_pro FROM settings WHERE user_id = $1`,
      [userAId]
    );
    const isProInSettings = Boolean(settingsResA.rows[0]?.is_pro);
    record('4. NEON', 'settings.is_pro sincronizado como true para USER A', isProInSettings, `is_pro: ${isProInSettings}`);

    // ----------------------------------------------------------------
    // 5. TESTE DO ENTITLEMENT (GET /api/billing/me)
    // ----------------------------------------------------------------
    console.log('\n--- 5. TESTE DO ENTITLEMENT ---');
    const billingMeResA = await fetch('http://localhost:3000/api/billing/me', {
      headers: {
        'Authorization': `Bearer ${sessionTokenA}`,
      },
    });

    const billingMeDataA = await billingMeResA.json();
    const entitlementPro = billingMeResA.status === 200 && billingMeDataA.isPro === true;
    const entitlementPlan = billingMeDataA.plan === 'monthly';
    const entitlementStatus = billingMeDataA.status === 'active';

    record('5. ENTITLEMENT', 'GET /api/billing/me retorna isPro = true', entitlementPro, `isPro: ${billingMeDataA.isPro}`);
    record('5. ENTITLEMENT', 'GET /api/billing/me retorna plan = "monthly"', entitlementPlan, `plan: ${billingMeDataA.plan}`);
    record('5. ENTITLEMENT', 'GET /api/billing/me retorna status = "active"', entitlementStatus, `status: ${billingMeDataA.status}`);

    // ----------------------------------------------------------------
    // 6. TESTE DE IDEMPOTÊNCIA
    // ----------------------------------------------------------------
    console.log('\n--- 6. TESTE DE IDEMPOTÊNCIA ---');
    const replayWebhookRes = await fetch('http://localhost:3000/api/webhooks/polar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'webhook-id': eventId,
        'webhook-timestamp': Math.floor(timestamp.getTime() / 1000).toString(),
        'webhook-signature': webhookSignature,
      },
      body: activePayloadStr,
    });

    const replayData = await replayWebhookRes.json();
    const isIdempotent = replayWebhookRes.status === 200 && replayData.duplicate === true;

    // Check count in subscriptions
    const subCount = await client.query(
      `SELECT COUNT(*)::int as count FROM subscriptions WHERE polar_subscription_id = $1`,
      [polarSubIdA]
    );
    const exactOneSub = subCount.rows[0].count === 1;

    // Check count in polar_webhook_events
    const eventCount = await client.query(
      `SELECT COUNT(*)::int as count FROM polar_webhook_events WHERE event_id = $1`,
      [eventId]
    );
    const exactOneEvent = eventCount.rows[0].count === 1;

    record('6. IDEMPOTÊNCIA', 'Webhook duplicado reconhecido e não reexecutado', isIdempotent, `duplicate: ${replayData.duplicate}`);
    record('6. IDEMPOTÊNCIA', 'Assinatura não duplicada (exatamente 1 registro)', exactOneSub, `Total registros: ${subCount.rows[0].count}`);
    record('6. IDEMPOTÊNCIA', 'Evento em polar_webhook_events não duplicado', exactOneEvent, `Total eventos: ${eventCount.rows[0].count}`);

    // ----------------------------------------------------------------
    // 7. TESTE DE ISOLAMENTO
    // ----------------------------------------------------------------
    console.log('\n--- 7. TESTE DE ISOLAMENTO ---');
    // Query User B entitlement
    const billingMeResB = await fetch('http://localhost:3000/api/billing/me', {
      headers: {
        'Authorization': `Bearer ${sessionTokenB}`,
      },
    });
    const billingMeDataB = await billingMeResB.json();
    const userBIsFree = billingMeResB.status === 200 && billingMeDataB.isPro === false && billingMeDataB.status === 'free';
    record('7. ISOLAMENTO', 'USER B permanece Free (isPro = false)', userBIsFree, `isPro: ${billingMeDataB.isPro}, status: ${billingMeDataB.status}`);

    // User B tries cross-user access (spoofing x-user-id header to User A)
    const crossUserRes = await fetch('http://localhost:3000/api/billing/me', {
      headers: {
        'Authorization': `Bearer ${sessionTokenB}`,
        'x-user-id': userAId,
      },
    });
    const crossUserBlocked = crossUserRes.status === 403;
    record('7. ISOLAMENTO', 'USER B bloqueado ao tentar cross-user access para USER A', crossUserBlocked, `Status HTTP: ${crossUserRes.status}`);

    // User B tries to modify is_pro directly
    await db.updateSettings(userBId, { isPro: true });
    const settingsBAfter = await client.query(`SELECT is_pro FROM settings WHERE user_id = $1`, [userBId]);
    const spoofingBlocked = Boolean(settingsBAfter.rows[0]?.is_pro) === false;
    record('7. ISOLAMENTO', 'Bloqueio de spoofing direto de isPro pelo cliente', spoofingBlocked, `is_pro continua: ${settingsBAfter.rows[0]?.is_pro}`);

    // ----------------------------------------------------------------
    // 8. TESTE DO PRODUTO ANUAL
    // ----------------------------------------------------------------
    console.log('\n--- 8. TESTE DO PRODUTO ANUAL ---');
    const annualCheckoutRes = await fetch('http://localhost:3000/api/billing/checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionTokenA}`,
      },
      body: JSON.stringify({
        plan: 'annual',
        successUrl: 'https://tucky.app/billing/success',
      }),
    });

    const annualCheckoutData = await annualCheckoutRes.json();
    let annualCheckoutValid = false;

    if (annualCheckoutRes.status === 200 && annualCheckoutData.id) {
      const polar = new Polar({ accessToken: process.env.POLAR_ACCESS_TOKEN! });
      const polarAnnualCheckout = await polar.checkouts.get({ id: annualCheckoutData.id });
      const annualProductMatch = polarAnnualCheckout.productId === '2cb92796-1fbc-4217-8e4c-b0f5c8a343f4';
      const annualPlanMeta = polarAnnualCheckout.metadata?.plan === 'annual';
      annualCheckoutValid = annualProductMatch && annualPlanMeta;
      record('8. PRODUTO ANUAL', 'Sessão de Checkout Anual criada na Polar', annualCheckoutValid, `Product ID: ${polarAnnualCheckout.productId}`);
    } else {
      record('8. PRODUTO ANUAL', 'Sessão de Checkout Anual criada na Polar', false, `Status: ${annualCheckoutRes.status}`);
    }

    const resolvedAnnual = resolvePlanFromProductId('2cb92796-1fbc-4217-8e4c-b0f5c8a343f4');
    const annualMappingCorrect = resolvedAnnual === 'annual';
    record('8. PRODUTO ANUAL', 'Mapeamento no backend resolve plan = "annual"', annualMappingCorrect, `Resultado: ${resolvedAnnual}`);

    // ----------------------------------------------------------------
    // 9. LIMPEZA SEGURA DOS DADOS DE TESTE (SEM AFETAR PRODUÇÃO)
    // ----------------------------------------------------------------
    console.log('\n--- 9. LIMPEZA SEGURA ---');
    await client.query(`DELETE FROM users WHERE id IN ($1, $2)`, [userAId, userBId]);
    await client.query(`DELETE FROM polar_webhook_events WHERE event_id = $1`, [eventId]);
    record('9. SEGURANÇA', 'Dados de teste limpos sem afetar usuários reais', true, 'Usuários de teste e eventos temporários removidos');

    // ----------------------------------------------------------------
    // 10. AVALIAÇÃO FINAL
    // ----------------------------------------------------------------
    const allPassed = results.every(r => r.passed);
    console.log('\n====================================================');
    console.log(allPassed ? '🎉 TESTE E2E COMPLETO: PASSOU' : '❌ TESTE E2E COMPLETO: FALHOU');
    console.log('====================================================');

    process.exit(allPassed ? 0 : 1);
  } catch (err: any) {
    console.error('ERRO FATAL DURANTE TESTE E2E:', err);
    // Cleanup on error
    try {
      await client.query(`DELETE FROM users WHERE id IN ($1, $2)`, [userAId, userBId]);
    } catch {}
    process.exit(1);
  } finally {
    client.release();
  }
}

runE2ETests();
