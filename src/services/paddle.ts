import type { Paddle } from '@paddle/paddle-js';

let paddleInstance: Paddle | null = null;
let initPromise: Promise<Paddle | null> | null = null;

export interface PaddleConfig {
  clientToken: string;
  environment: 'production' | 'sandbox';
  monthlyPriceId: string;
  annualPriceId: string;
}

export async function fetchPaddleConfig(): Promise<PaddleConfig> {
  try {
    const res = await fetch('/api/billing/config');
    if (res.ok) {
      const data = await res.json();
      return {
        clientToken: data.clientToken || (import.meta.env.VITE_PADDLE_CLIENT_TOKEN as string) || '',
        environment: (data.environment || (import.meta.env.VITE_PADDLE_ENVIRONMENT as string) || 'production') as 'production' | 'sandbox',
        monthlyPriceId: data.monthlyPriceId || (import.meta.env.VITE_PADDLE_MONTHLY_PRICE_ID as string) || '',
        annualPriceId: data.annualPriceId || (import.meta.env.VITE_PADDLE_ANNUAL_PRICE_ID as string) || '',
      };
    }
  } catch {
    // Fallback to import.meta.env
  }

  return {
    clientToken: (import.meta.env.VITE_PADDLE_CLIENT_TOKEN as string) || '',
    environment: ((import.meta.env.VITE_PADDLE_ENVIRONMENT as string) || 'production') as 'production' | 'sandbox',
    monthlyPriceId: (import.meta.env.VITE_PADDLE_MONTHLY_PRICE_ID as string) || '',
    annualPriceId: (import.meta.env.VITE_PADDLE_ANNUAL_PRICE_ID as string) || '',
  };
}

export async function getPaddle(): Promise<Paddle | null> {
  if (paddleInstance) return paddleInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const config = await fetchPaddleConfig();
      const token = config.clientToken.trim();

      if (!token || token === 'TEST_CLIENT_TOKEN') {
        console.warn('[Paddle.js] Client token is not available. Hosted checkout URL will be used.');
        return null;
      }

      // Live Paddle client tokens begin with 'live_'
      const env = config.environment === 'production' ? 'production' : 'sandbox';

      const { initializePaddle } = await import('@paddle/paddle-js');
      paddleInstance = await initializePaddle({
        environment: env,
        token: token,
      });

      return paddleInstance;
    } catch (err) {
      console.warn('[Paddle.js] Failed to initialize overlay:', err);
      return null;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

