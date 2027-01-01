import name from './name.json'

/**
 * TutorsHubs public contacts — edit this file only.
 * Adnan can swap names, WhatsApp, and email in about 30 seconds.
 */
export const brand = {
  /** Edit name.json: the server and the emails read it too. */
  name,
  tagline: {
    en: 'Exam results families can trust. Vetted 1-on-1 tutors for KSA & UAE.',
    ar: 'نتائج امتحانات تثق بها العائلات. معلّمون موثوقون لحصص فردية في السعودية والإمارات.',
  },
  /** Digits only, country code included, no + or spaces. Used in wa.me links. */
  whatsappNumber: (import.meta.env.VITE_WHATSAPP_NUMBER || '966598260043').replace(/[^0-9]/g, ''),
  whatsappDisplay: import.meta.env.VITE_WHATSAPP_NUMBER || '+966 59 826 0043',
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || 'adnan@vizprosolutions.com',
  defaultCurrency: 'SAR' as const,
  defaultLanguage: 'en' as const,
} as const

export type Currency = 'SAR' | 'AED'
export type Language = 'en' | 'ar'
