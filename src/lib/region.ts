/**
 * Delivery country and display currency. Prices are stored and charged in KWD;
 * other GCC currencies are shown converted with the rates below (admin can override
 * them with the `currency_rates` setting, e.g. {"SAR": 12.2}).
 */
export type CountryCode = 'KW' | 'SA' | 'AE' | 'QA' | 'BH' | 'OM';

export interface Country {
  code: CountryCode;
  name: string;
  nameEn: string;
  unit: string;
  unitEn: string;
  currency: string;
  /** Units of this currency per 1 KWD. */
  rate: number;
  decimals: number;
}

export const countries: Country[] = [
  { code: 'KW', name: 'الكويت', nameEn: 'Kuwait', unit: 'د.ك', unitEn: 'KWD', currency: 'KWD', rate: 1, decimals: 3 },
  { code: 'SA', name: 'السعودية', nameEn: 'Saudi Arabia', unit: 'ر.س', unitEn: 'SAR', currency: 'SAR', rate: 12.2, decimals: 2 },
  { code: 'AE', name: 'الإمارات', nameEn: 'UAE', unit: 'د.إ', unitEn: 'AED', currency: 'AED', rate: 11.95, decimals: 2 },
  { code: 'QA', name: 'قطر', nameEn: 'Qatar', unit: 'ر.ق', unitEn: 'QAR', currency: 'QAR', rate: 11.85, decimals: 2 },
  { code: 'BH', name: 'البحرين', nameEn: 'Bahrain', unit: 'د.ب', unitEn: 'BHD', currency: 'BHD', rate: 1.225, decimals: 3 },
  { code: 'OM', name: 'عُمان', nameEn: 'Oman', unit: 'ر.ع', unitEn: 'OMR', currency: 'OMR', rate: 1.255, decimals: 3 },
];

const KEY = 'darwajd.country';
function read(): CountryCode {
  try {
    const v = localStorage.getItem(KEY) as CountryCode | null;
    if (v && countries.some((c) => c.code === v)) return v;
  } catch {
    /* storage blocked */
  }
  return 'KW';
}

export const countryCode: CountryCode = read();
export const country: Country = countries.find((c) => c.code === countryCode)!;
export const isKuwait = countryCode === 'KW';

/** Saves the choice and reloads so every price on the page is shown in the new currency. */
export function setCountry(code: CountryCode) {
  try {
    localStorage.setItem(KEY, code);
  } catch {
    /* ignore */
  }
  window.location.reload();
}

const RATES_KEY = 'darwajd.rates';

function setRates(rates: unknown) {
  if (!rates || typeof rates !== 'object') return;
  for (const c of countries) {
    const r = Number((rates as Record<string, unknown>)[c.currency]);
    if (c.code !== 'KW' && Number.isFinite(r) && r > 0) c.rate = r;
  }
}

// Rates from the last visit apply straight away, so the first render already uses them.
try {
  setRates(JSON.parse(localStorage.getItem(RATES_KEY) ?? 'null'));
} catch {
  /* ignore */
}

/** Applies admin-set rates (setting `currency_rates`) and keeps them for the next visit. */
export function applyRates(rates: unknown) {
  setRates(rates);
  try {
    if (rates && typeof rates === 'object') localStorage.setItem(RATES_KEY, JSON.stringify(rates));
  } catch {
    /* ignore */
  }
}
