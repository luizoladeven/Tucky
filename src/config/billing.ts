export type SupportedBillingCountry = 'BR' | 'US' | 'DE' | 'FR' | 'ES' | 'PT' | 'GB';

export interface CountryInfo {
  code: SupportedBillingCountry;
  name: string;
  flag: string;
  currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
  currencySymbol: string;
}

export const SUPPORTED_BILLING_COUNTRIES: CountryInfo[] = [
  { code: 'BR', name: 'Brasil', flag: '🇧🇷', currency: 'BRL', currencySymbol: 'R$' },
  { code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD', currencySymbol: '$' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', currency: 'EUR', currencySymbol: '€' },
  { code: 'FR', name: 'France', flag: '🇫🇷', currency: 'EUR', currencySymbol: '€' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸', currency: 'EUR', currencySymbol: '€' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹', currency: 'EUR', currencySymbol: '€' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', currencySymbol: '£' },
];

export interface PlanPricing {
  currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
  currencySymbol: string;
  monthlyNumeric: number;
  annualNumeric: number;
  monthlyFormatted: string;
  annualFormatted: string;
  annualMonthlyEquivalentNumeric: number;
  annualMonthlyEquivalentFormatted: string;
  savingsPercentage: number;
}

export const POLAR_PRODUCT_IDS = {
  monthly: '86606871-eb46-4f61-8ad0-62e03ca3523d',
  annual: '2cb92796-1fbc-4217-8e4c-b0f5c8a343f4',
} as const;

export const OFFICIAL_PRICING: Record<SupportedBillingCountry, {
  currency: 'BRL' | 'USD' | 'EUR' | 'GBP';
  currencySymbol: string;
  monthly: number;
  annual: number;
}> = {
  BR: {
    currency: 'BRL',
    currencySymbol: 'R$',
    monthly: 16.99,
    annual: 119.99,
  },
  US: {
    currency: 'USD',
    currencySymbol: '$',
    monthly: 13.99,
    annual: 119.99,
  },
  DE: {
    currency: 'EUR',
    currencySymbol: '€',
    monthly: 8.99,
    annual: 99.99,
  },
  FR: {
    currency: 'EUR',
    currencySymbol: '€',
    monthly: 8.99,
    annual: 99.99,
  },
  ES: {
    currency: 'EUR',
    currencySymbol: '€',
    monthly: 8.99,
    annual: 99.99,
  },
  PT: {
    currency: 'EUR',
    currencySymbol: '€',
    monthly: 8.99,
    annual: 99.99,
  },
  GB: {
    currency: 'GBP',
    currencySymbol: '£',
    monthly: 8.99,
    annual: 99.99,
  },
};

/**
 * Calculates real savings percentage comparing 12 monthly payments vs 1 annual upfront payment.
 * Formula: (1 - (annual / (monthly * 12))) * 100
 */
export function calculateSavingsPercentage(monthly: number, annual: number): number {
  if (monthly <= 0) return 0;
  const fullYearlyCost = monthly * 12;
  const diff = fullYearlyCost - annual;
  const ratio = diff / fullYearlyCost;
  return Math.round(ratio * 100);
}

/**
 * Calculates the monthly equivalent of the annual plan.
 * Formula: annual / 12
 */
export function calculateMonthlyEquivalent(annual: number): number {
  return Math.round((annual / 12) * 100) / 100;
}

/**
 * Formats a currency value based on country locale.
 */
export function formatCurrencyValue(val: number, country: SupportedBillingCountry | 'BR' | 'US' = 'BR'): string {
  switch (country) {
    case 'BR':
      return val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'DE':
      return val.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'FR':
      return val.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'ES':
      return val.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'PT':
      return val.toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'GB':
      return val.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'US':
    default:
      return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
}

/**
 * Returns centralized pricing and dynamic calculations for a specific country / locale.
 */
export function getBillingPlanPricing(country: SupportedBillingCountry | 'BR' | 'US' = 'BR'): PlanPricing {
  const targetCountry = (country in OFFICIAL_PRICING ? country : 'US') as SupportedBillingCountry;
  const raw = OFFICIAL_PRICING[targetCountry] || OFFICIAL_PRICING.US;

  const savings = calculateSavingsPercentage(raw.monthly, raw.annual);
  const monthlyEq = calculateMonthlyEquivalent(raw.annual);

  const sym = raw.currencySymbol;
  const monthlyStr = `${sym} ${formatCurrencyValue(raw.monthly, targetCountry)}`;
  const annualStr = `${sym} ${formatCurrencyValue(raw.annual, targetCountry)}`;
  const monthlyEqStr = `${sym} ${formatCurrencyValue(monthlyEq, targetCountry)}`;

  return {
    currency: raw.currency,
    currencySymbol: sym,
    monthlyNumeric: raw.monthly,
    annualNumeric: raw.annual,
    monthlyFormatted: monthlyStr,
    annualFormatted: annualStr,
    annualMonthlyEquivalentNumeric: monthlyEq,
    annualMonthlyEquivalentFormatted: monthlyEqStr,
    savingsPercentage: savings,
  };
}
