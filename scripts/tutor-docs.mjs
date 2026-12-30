// Shared by the test scripts: small files with real signatures, and the whole vetting of one tutor over the API.
export const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from('test picture')])
export const REQUIRED = ['identity', 'degree', 'teaching', 'iban']

/** Sends one file the way the browser does. `call(route, body, status)` is the test's own request function. */
export async function sendFile(call, application, kind, {mime = 'image/png', bytes = PNG, label = kind + '.png', part = 1048576} = {}) {
 const {id} = await call('tutor-documents', {action: 'start', application, kind, mime, size: bytes.length, label, consent: true})
 let result
 for (let at = 0, index = 0; at < bytes.length; at += part, index++) result = await call('tutor-documents', {action: 'chunk', id, index, data: bytes.subarray(at, at + part).toString('base64')})
 return result.id
}

/** `as(cookie)` changes who the next calls are from. Ends signed in as the admin. */
export async function vet(call, as, {tutor, admin, application}) {
 as(tutor)
 const ids = []
 for (const kind of REQUIRED) ids.push(await sendFile(call, application, kind))
 as(admin)
 for (const id of ids) await call('tutor-onboarding', {action: 'review', id, state: 'verified'})
 await call('tutor-onboarding', {action: 'demo', id: application})
}
