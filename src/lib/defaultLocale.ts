import type {Currency, Language} from '../config/brand'

/** First language and currency for someone with no saved choice. The device's time zone says the country without sending an address anywhere. */
export function defaultLocale(): {language?: Language; currency?: Currency} {
  let zone = ''
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone } catch { /* An old browser: keep the site's own defaults. */ }
  if (zone === 'Asia/Riyadh') return {language: 'ar', currency: 'SAR'}
  if (zone === 'Asia/Dubai') return {currency: 'AED'}
  return {}
}
