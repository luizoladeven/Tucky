export interface PlanPricing {
  currency: 'BRL' | 'USD';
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

export const OFFICIAL_PRICING: Record<'BR' | 'US', {
  currency: 'BRL' | 'USD';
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
    currencySymbol: 'US$',
    monthly: 13.99,
    annual: 119.99,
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
export function formatCurrencyValue(val: number, country: 'BR' | 'US'): string {
  if (country === 'BR') {
    return val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Returns centralized pricing and dynamic calculations for a specific country / locale.
 */
export function getBillingPlanPricing(country: 'BR' | 'US' = 'BR'): PlanPricing {
  const isBR = country === 'BR';
  const raw = OFFICIAL_PRICING[isBR ? 'BR' : 'US'];

  const savings = calculateSavingsPercentage(raw.monthly, raw.annual);
  const monthlyEq = calculateMonthlyEquivalent(raw.annual);

  const sym = raw.currencySymbol;
  const monthlyStr = `${sym} ${formatCurrencyValue(raw.monthly, isBR ? 'BR' : 'US')}`;
  const annualStr = `${sym} ${formatCurrencyValue(raw.annual, isBR ? 'BR' : 'US')}`;
  const monthlyEqStr = `${sym} ${formatCurrencyValue(monthlyEq, isBR ? 'BR' : 'US')}`;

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
