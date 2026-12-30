// Public pages have real addresses (/academy, /tutors/some-name, /ar/uae). The signed-in app and the sections of a page
// stay hash routes (#dashboard/home, #packages). server/web.mjs reads the same page lists for the head tags and the sitemap.
import fixed from '../config/pages.json'
import landing from '../config/landingPages.json'
import type {Currency, Language} from '../config/brand'

export type PageInfo = {path: string; lang: Language; currency?: Currency; title: Record<Language, string>; description: Record<Language, string>}
export const landingPages = landing as unknown as PageInfo[]
const pages = [...(fixed as unknown as PageInfo[]), ...landingPages]

export type View = 'home' | 'tutors' | 'tutor' | 'academy' | 'check' | 'landing' | 'missing'
export type Route = {path: string; hash: string; view: View; page?: PageInfo; slug?: string}

const APP = /^#(dashboard|jobs|signin|signup|forgot|reset|account|verify-email)(\/|\?|$)/
// Everything a link on the home page can point to.
const SECTION = /^#(top|how|check|report|finder|tutors|packages|safety|apply|history|profile-calendar|tutor-.+)?$/

/** Splits "/ar/uae/" into the language prefix and the page address. */
export function splitPath(pathname: string): {lang: Language | null; path: string} {
 const match = /^\/(ar|en)(?=\/|$)/.exec(pathname)
 const path = (match ? pathname.slice(3) : pathname).replace(/\/+$/, '') || '/'
 return {lang: (match?.[1] as Language) ?? null, path}
}

export function readRoute(): Route {
 const {path} = splitPath(location.pathname), hash = location.hash
 const base = {path, hash, page: pages.find((p) => p.path === path)}
 if (path === '/') return {...base, view: !hash || APP.test(hash) || SECTION.test(hash) ? 'home' : 'missing'}
 if (path === '/tutors') return {...base, view: 'tutors'}
 if (path === '/academy') return {...base, view: 'academy'}
 if (path === '/level-check') return {...base, view: 'check'}
 const slug = /^\/tutors\/([a-z0-9-]+)$/.exec(path)?.[1]
 if (slug) return {...base, view: 'tutor', slug}
 return {...base, view: landingPages.some((p) => p.path === path) ? 'landing' : 'missing'}
}

/** The language a page opens in when the visitor has not chosen one. */
export const pageLanguage = (path: string): Language => pages.find((p) => p.path === path)?.lang ?? 'en'

/** The address of a page in a language. The page's own language has no prefix: /ksa is Arabic, /en/ksa is English. */
export function localPath(path: string, language: Language): string {
 if (language === pageLanguage(path)) return path
 return '/' + language + (path === '/' ? '' : path)
}

let language: Language = 'en'
/** Keeps the address in step with the language on screen, so a copied link opens the same way. */
export function showLanguage(next: Language) {
 language = next
 const {path} = splitPath(location.pathname)
 const address = localPath(path, next)
 if (address !== location.pathname) history.replaceState(history.state, '', address + location.search + location.hash)
}

function announce() {
 window.dispatchEvent(new HashChangeEvent('hashchange'))
}

/** Opens a page of this site without loading it again. Takes "/academy", "/#packages" or "#dashboard/home". */
export function go(href: string, replace = false) {
 const target = new URL(href.startsWith('#') ? '/' + href : href, location.origin)
 const next = localPath(splitPath(target.pathname).path, language) + target.search + target.hash
 history[replace || next === location.pathname + location.search + location.hash ? 'replaceState' : 'pushState'](null, '', next)
 announce()
 if (!target.hash) window.scrollTo({top: 0, behavior: 'instant'})
}

// Old links such as /#academy/<invite> still open, and app pages always sit on the home address.
function tidy() {
 const {path} = splitPath(location.pathname), hash = location.hash
 const course = /^#academy(?:\/(.*))?$/.exec(hash)
 if (course) history.replaceState(null, '', localPath('/academy', language) + (course[1] ? '#' + course[1] : ''))
 else if (path !== '/' && APP.test(hash)) history.replaceState(null, '', localPath('/', language) + hash)
}

let shown = ''
/** Call once, before the app is drawn, so this runs ahead of every other hashchange listener. */
export function startRouter() {
 tidy()
 shown = location.pathname
 window.addEventListener('hashchange', () => { tidy(); shown = location.pathname })
 // Back and forward between two pages change no hash, so tell the app. An older entry may carry the other language.
 window.addEventListener('popstate', () => {
  const moved = location.pathname !== shown
  showLanguage(language)
  if (moved) announce()
 })
 document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = (event.target as Element).closest?.('a[href]')
  if (!link || link.hasAttribute('download') || (link.getAttribute('target') || '_self') !== '_self') return
  const href = link.getAttribute('href')!
  if (href.startsWith('#')) {
   // Sections live on the home page. From another page, go there first.
   if (href === '#' || splitPath(location.pathname).path === '/' || !SECTION.test(href) || document.getElementById(href.slice(1))) return
  } else if (!href.startsWith('/') || href.startsWith('//') || href.startsWith('/api/') || /\.\w+$/.test(href.split(/[?#]/)[0]) || (splitPath(href.split(/[?#]/)[0]).lang ?? language) !== language) return
  event.preventDefault()
  go(href === '#top' ? '/' : href)
 })
}
