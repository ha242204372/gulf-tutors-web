import {useEffect, useState} from 'react'

/** What the owner has confirmed under Settings. Empty until then, and the pages stay silent about it. */
export type SiteFacts = {pay: string[]; numbers: {cr?: string; nelc?: string; mohre?: string}}

export const payNames: Record<string, [en: string, ar: string]> = {
 mada: ['mada', 'مدى'], visa: ['Visa', 'Visa'], mastercard: ['Mastercard', 'Mastercard'], amex: ['American Express', 'American Express'],
 applepay: ['Apple Pay', 'Apple Pay'], samsungpay: ['Samsung Pay', 'Samsung Pay'], stcpay: ['STC Pay', 'STC Pay'],
}
export const numberNames: Record<keyof SiteFacts['numbers'], [en: string, ar: string]> = {
 cr: ['Saudi commercial registration', 'السجل التجاري السعودي'], nelc: ['NELC licence', 'ترخيص المركز الوطني للتعليم الإلكتروني'], mohre: ['MOHRE licence', 'ترخيص وزارة الموارد البشرية والتوطين'],
}

let loaded: Promise<(SiteFacts & {palette: string}) | null> | undefined
/** One request for the whole page. */
export const loadSite = (again = false) => {
 if (!loaded || again) loaded = fetch('/api/site').then((r) => (r.ok ? r.json() : null)).catch(() => null)
 return loaded
}

export function useSiteFacts(): SiteFacts {
 const [facts, set] = useState<SiteFacts>({pay: [], numbers: {}})
 useEffect(() => {
  let alive = true
  void loadSite().then((v) => { if (alive && v) set({pay: v.pay ?? [], numbers: v.numbers ?? {}}) })
  return () => { alive = false }
 }, [])
 return facts
}
