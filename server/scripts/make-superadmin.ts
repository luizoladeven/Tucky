import 'dotenv/config';
import { Pool } from 'pg';

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();

  if (!email) {
    console.error('=====================================================');
    console.error(' [Tucky Security] Promoção Segura de Superadmin via CLI');
    console.error('=====================================================');
    console.error('Uso: npm run make-superadmin <email-do-usuario>');
    console.error('Exemplo: npm run make-superadmin sheylondev@gmail.com');
    process.exit(1);
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('[ERRO] DATABASE_URL não definida nas variáveis de ambiente.');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
  });

  try {
    const userRes = await pool.query(
      'SELECT id, email, name, role, status FROM users WHERE LOWER(email) = $1',
      [email]
    );

    if (userRes.rows.length === 0) {
      console.error(`[ERRO] Nenhum usuário encontrado com o e-mail: "${email}"`);
      process.exit(1);
    }

    const user = userRes.rows[0];
    console.log(`Usuário encontrado: ${user.name} (${user.email}) | ID: ${user.id}`);
    console.log(`Role atual: ${user.role} | Status: ${user.status}`);

    if (user.role === 'superadmin') {
      console.log(`[INFO] O usuário ${email} já é superadmin.`);
      process.exit(0);
    }

    // Promove o usuário e grava log de auditoria
    await pool.query(
      'UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2',
      ['superadmin', user.id]
    );

    const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    await pool.query(
      `INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, details, created_at)
       VALUES ($1, $2, 'CLI_PROMOTE_SUPERADMIN', 'user', $3, $4, NOW())`,
      [
        logId,
        user.id,
        user.id,
        JSON.stringify({
          email: user.email,
          previousRole: user.role,
          newRole: 'superadmin',
          promotedVia: 'CLI_SCRIPT',
        }),
      ]
    );

    console.log(`[SUCESSO] Usuário "${user.email}" promovido com sucesso para SUPERADMIN!`);
    console.log(`[AUDITORIA] Registro de auditoria criado com ID: ${logId}`);
  } catch (err: any) {
    console.error('[ERRO FATAL]', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
