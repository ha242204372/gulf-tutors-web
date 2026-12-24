import type { Currency, Language } from '../config/brand'

export function formatMoney(amount: number, currency: Currency, language: Language): string {
  const value = amount.toLocaleString('en-US')
  if (language === 'ar') {
    return `${value} ${currency === 'SAR' ? 'ر.س' : 'د.إ'}`
  }
  return `${currency} ${value}`
}
