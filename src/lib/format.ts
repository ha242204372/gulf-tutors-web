import type { Currency, Language } from '../config/brand'

export function formatMoney(amount: number, currency: Currency, language: Language): string {
  const value = amount.toLocaleString('en-US')
  if (language === 'ar') {
    return `${value} ${currency === 'SAR' ? 'ر.س' : 'د.إ'}`
  }
  return `${currency} ${value}`
}

export type LocalCurrency = 'QAR' | 'KWD' | 'OMR' | 'BHD'
// How much one Saudi riyal is worth. All but the Kuwaiti dinar are pegged to the dollar, as the riyal is.
// Kuwaiti dinar: rate of 30 December 2026. Shown as a guide only; nobody is charged in these currencies.
const perRiyal: Record<LocalCurrency, number> = { QAR: 3.64 / 3.75, KWD: 0.0834, OMR: 0.3845 / 3.75, BHD: 0.376 / 3.75 }
const arabicNames: Record<LocalCurrency, string> = { QAR: 'ر.ق', KWD: 'د.ك', OMR: 'ر.ع', BHD: 'د.ب' }

/** "About QAR 795", for the country pages where we charge in riyals. */
export function localGuide(sar: number, local: LocalCurrency, language: Language): string {
  const value = Math.round(sar * perRiyal[local]).toLocaleString('en-US')
  return language === 'ar' ? `نحو ${value} ${arabicNames[local]}` : `About ${local} ${value}`
}
