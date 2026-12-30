// The sign-in page and where to go after it. The page is a hash route like the rest of the app.
const KEY = 'vz-next'

export type AuthView = 'signin' | 'signup' | 'forgot' | 'reset'

export function authView(hash: string): AuthView | null {
 const page = hash.slice(1).split('/')[0]
 if (page === 'account') return 'signin'
 return page === 'signin' || page === 'signup' || page === 'forgot' || page === 'reset' ? page : null
}

/** Opens the sign-in page and remembers the page to return to. */
export function openSignIn(replace = false) {
 if (!authView(location.hash)) sessionStorage.setItem(KEY, location.hash)
 if (replace) location.replace('#signin')
 else location.hash = 'signin'
}

/** The remembered page, once. Only pages that need an account are worth returning to. */
export function takeNext(): string {
 const next = sessionStorage.getItem(KEY) || ''
 sessionStorage.removeItem(KEY)
 return /^#(dashboard|jobs|academy)/.test(next) ? next : ''
}
