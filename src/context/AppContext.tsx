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
import { defaultLocale } from '../lib/defaultLocale'
import { pageLanguage, readRoute, showLanguage, splitPath } from '../lib/route'

const LANGUAGE_KEY = 'vz-language'
const CURRENCY_KEY = 'vz-currency'
/** A choice the visitor made earlier in this browser. Storage can be blocked, so every use is guarded. */
function saved<T extends string>(key: string, allowed: readonly T[]): T | undefined {
  try {
    return allowed.find((value) => value === localStorage.getItem(key))
  } catch {
    return undefined
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // The choice then lasts until the page is closed.
  }
}
/** /ar/uae names its language. Otherwise the visitor's last choice counts, then Arabic in Saudi Arabia, then the page's own language. */
function firstLanguage(): Language {
  const { lang, path } = splitPath(location.pathname)
  return lang ?? saved(LANGUAGE_KEY, ['en', 'ar'] as const) ?? defaultLocale().language ?? pageLanguage(path)
}

type FinderState = {
  curriculum: string
  subject: string
  grade: string
  femaleOnly: boolean
  /** The tutor's country, in English as saved on the profile. */
  from: string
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
  from: '',
  priceMin: '',
  priceMax: '',
  when: '',
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(firstLanguage)
  const [currency, setCurrencyState] = useState<Currency>(
    () => saved(CURRENCY_KEY, ['SAR', 'AED'] as const) ?? readRoute().page?.currency ?? defaultLocale().currency ?? brand.defaultCurrency,
  )
  const [finder, setFinderState] = useState<FinderState>(defaultFinder)

  const setLanguage = useCallback((next: Language) => {
    save(LANGUAGE_KEY, next)
    setLanguageState(next)
  }, [])

  const setCurrency = useCallback((next: Currency) => {
    save(CURRENCY_KEY, next)
    setCurrencyState(next)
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
    showLanguage(language)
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
    [language, setLanguage, currency, setCurrency, finder, setFinder, resetFinder],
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
