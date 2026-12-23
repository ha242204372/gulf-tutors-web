/**
 * Brand & contact placeholders — edit this file only.
 * Adnan can swap names, WhatsApp, and email in about 30 seconds.
 */
export const brand = {
  name: {
    en: 'Gulf Tutors',
    ar: 'معلمو الخليج',
  },
  tagline: {
    en: 'Exam results families can trust. Vetted 1-on-1 tutors for KSA & UAE.',
    ar: 'نتائج امتحانات تثق بها العائلات. معلّمون موثوقون لحصص فردية في السعودية والإمارات.',
  },
  /** Digits only, country code included, no + or spaces. Used in wa.me links. */
  whatsappNumber: '966500000000',
  whatsappDisplay: '+966 50 000 0000',
  supportEmail: 'hello@gulftutors.example',
  defaultCurrency: 'SAR' as const,
  defaultLanguage: 'en' as const,
} as const

export type Currency = 'SAR' | 'AED'
export type Language = 'en' | 'ar'
