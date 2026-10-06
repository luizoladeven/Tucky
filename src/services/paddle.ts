import { initializePaddle, Paddle } from '@paddle/paddle-js';

let paddleInstance: Paddle | null = null;
let initAttempted = false;

export async function getPaddle(): Promise<Paddle | null> {
  if (paddleInstance) return paddleInstance;
  if (initAttempted) return null;

  initAttempted = true;
  try {
    const clientToken = (import.meta.env.VITE_PADDLE_CLIENT_TOKEN as string) || '';
    const env = (import.meta.env.VITE_PADDLE_ENVIRONMENT as string) || 'production';

    if (!clientToken || clientToken.trim() === '' || clientToken === 'TEST_CLIENT_TOKEN') {
      console.warn('VITE_PADDLE_CLIENT_TOKEN is not configured for Paddle.js overlay. Falling back to hosted checkout URL.');
      return null;
    }

    paddleInstance = await initializePaddle({
      environment: env === 'production' ? 'production' : 'sandbox',
      token: clientToken.trim(),
    });
    return paddleInstance;
  } catch (err) {
    console.warn('Failed to initialize Paddle.js overlay:', err);
    return null;
  }
}
