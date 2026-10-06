import 'dotenv/config';

console.log('=== PADDLE ENVIRONMENT AUDIT ===');
const checkVar = (name: string) => {
  const val = process.env[name];
  if (!val) {
    return { present: false, length: 0, prefix: 'NONE' };
  }
  const prefix = val.length > 8 ? val.substring(0, 6) + '...' : val.substring(0, 2) + '...';
  return { present: true, length: val.length, prefix };
};

const vars = [
  'PADDLE_API_KEY',
  'PADDLE_CLIENT_TOKEN',
  'VITE_PADDLE_CLIENT_TOKEN',
  'PADDLE_WEBHOOK_SECRET',
  'PADDLE_MONTHLY_PRICE_ID',
  'PADDLE_ANNUAL_PRICE_ID',
  'PADDLE_ENVIRONMENT',
  'APP_URL',
  'DATABASE_URL',
  'PORT',
  'NODE_ENV'
];

for (const v of vars) {
  const res = checkVar(v);
  console.log(`${v}: present=${res.present}, length=${res.length}, prefix=${res.prefix}`);
}
