import { brand } from '../config/brand'

export function whatsappUrl(message: string): string {
  return `https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(message)}`
}

/** Opens WhatsApp with a text and lets the person choose who gets it. */
export const shareUrl = (message: string) => `https://wa.me/?text=${encodeURIComponent(message)}`

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15
}

// Country codes offered beside a phone number, the Gulf first.
export const phoneCodes = ['966', '971', '974', '965', '973', '968', '962', '20', '92', '91', '44']

/** "+966501234567", or '' when it cannot be a mobile number. Accepts a leading 0, spaces, Arabic digits, or a full number with + or 00. */
export function joinPhone(code: string, raw: string): string {
  const typed = raw.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[^\d+]/g, '')
  const full = /^(\+|00)/.test(typed) ? typed.replace(/^(\+|00)/, '') : code + typed.replace(/^0/, '')
  const gulf = /^(966|971)/.test(full) ? /^(966|971)5\d{8}$/ : /^[1-9]\d{8,14}$/
  return gulf.test(full) ? '+' + full : ''
}

/** Country code and the rest, for editing a saved number. */
export function splitPhone(value: string | null | undefined, fallback: string): [string, string] {
  const code = value && phoneCodes.find((c) => value.startsWith('+' + c))
  return code ? [code, value.slice(code.length + 1)] : [fallback, value || '']
}
