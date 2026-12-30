import {go, readRoute} from './route'

// The sign-in page and where to go after it. The page is a hash route like the rest of the app.
const KEY = 'vz-next'
export const CALL_PAGE = '#dashboard/call'

export type AuthView = 'signin' | 'signup' | 'forgot' | 'reset'

export function authView(hash: string): AuthView | null {
 const page = hash.slice(1).split('/')[0]
 if (page === 'account') return 'signin'
 return page === 'signin' || page === 'signup' || page === 'forgot' || page === 'reset' ? page : null
}

/** Opens the sign-in page and remembers the page to return to. */
export function openSignIn(replace = false, page: 'signin' | 'signup' = 'signin') {
 const {path, hash} = readRoute()
 if (!authView(hash)) sessionStorage.setItem(KEY, (path === '/' ? '' : path) + hash)
 go('#' + page, replace)
}

/** The visitor came to ask for a call. */
export const wantsCall = () => sessionStorage.getItem(KEY) === CALL_PAGE

/** The remembered page, once. Only pages that need an account are worth returning to. */
export function takeNext(): string {
 const next = sessionStorage.getItem(KEY) || ''
 sessionStorage.removeItem(KEY)
 return /^(#(dashboard|jobs)|\/academy)/.test(next) ? next : ''
}
