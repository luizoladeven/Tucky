import { loadStripe, Stripe, StripeEmbeddedCheckout } from '@stripe/stripe-js';

let stripePromise: Promise<Stripe | null> | null = null;

export async function fetchStripePublishableKey(): Promise<string> {
  const envKey = (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string) || '';
  if (envKey && envKey.trim()) return envKey.trim();

  try {
    const res = await fetch('/api/billing/config');
    if (res.ok) {
      const data = await res.json();
      const fetchedKey = (data.stripePublishableKey || '').trim();
      if (fetchedKey) return fetchedKey;
    }
  } catch {
    // Fallback
  }

  return '';
}

export async function getStripe(): Promise<Stripe | null> {
  if (!stripePromise) {
    stripePromise = (async () => {
      const key = await fetchStripePublishableKey();
      if (!key) {
        console.warn('[Stripe.js] Publishable key is not configured.');
        return null;
      }
      return loadStripe(key);
    })();
  }
  return stripePromise;
}

export type { StripeEmbeddedCheckout };

export async function initializeEmbeddedCheckout(
  stripe: Stripe,
  options: {
    clientSecret?: string;
    onComplete?: () => void;
  }
): Promise<StripeEmbeddedCheckout> {
  const stripeAny = stripe as any;
  if (typeof stripeAny.createEmbeddedCheckoutPage === 'function') {
    return stripeAny.createEmbeddedCheckoutPage(options);
  }
  throw new Error('Embedded Checkout não é suportado pelo cliente Stripe.');
}
