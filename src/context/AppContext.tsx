import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { brand, type Currency, type Language } from '../config/brand'
import type { OpenTime } from '../data/tutors'
import { messages, type Messages } from '../i18n/messages'

type FinderState = {
  curriculum: string
  subject: string
  grade: string
  femaleOnly: boolean
  /** Monthly price in the chosen currency, as typed. Empty means no limit. */
  priceMin: string
  priceMax: string
  when: OpenTime | ''
}

type AppContextValue = {
  language: Language
  setLanguage: (language: Language) => void
  currency: Currency
  setCurrency: (currency: Currency) => void
  t: Messages
  finder: FinderState
  setFinder: (next: Partial<FinderState>) => void
  resetFinder: () => void
}

const defaultFinder: FinderState = {
  curriculum: '',
  subject: '',
  grade: '',
  femaleOnly: false,
  priceMin: '',
  priceMax: '',
  when: '',
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(brand.defaultLanguage)
  const [currency, setCurrency] = useState<Currency>(brand.defaultCurrency)
  const [finder, setFinderState] = useState<FinderState>(defaultFinder)

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next)
  }, [])

  const setFinder = useCallback((next: Partial<FinderState>) => {
    setFinderState((prev) => ({ ...prev, ...next }))
  }, [])

  const resetFinder = useCallback(() => {
    setFinderState(defaultFinder)
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    document.title =
      language === 'ar'
        ? `${brand.name.ar} — تعليم فردي موثوق للسعودية والإمارات`
        : `${brand.name.en} — Vetted 1-on-1 tutoring for KSA & UAE`
  }, [language])

  const value = useMemo<AppContextValue>(
    () => ({
      language,
      setLanguage,
      currency,
      setCurrency,
      t: messages[language],
      finder,
      setFinder,
      resetFinder,
    }),
    [language, setLanguage, currency, finder, setFinder, resetFinder],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider')
  }
  return ctx
}
