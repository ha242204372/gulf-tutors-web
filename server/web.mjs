// The public web server: security headers, HTTPS redirect, page addresses with their own head tags, robots.txt and sitemap.xml.
import express from 'express'
import {existsSync, readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {demoFilter} from './demo.mjs'
import {NAME} from './name.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const list = (name) => JSON.parse(readFileSync(root + 'src/config/' + name, 'utf8'))
const pages = [...list('pages.json'), ...list('landingPages.json')]
const other = {en: 'ar', ar: 'en'}

const siteOrigin = () => process.env.PUBLIC_ORIGIN || ''
const isPublicHttps = () => siteOrigin().startsWith('https://')

function contentPolicy() {
 // The live class connects straight to LiveKit. LiveKit Cloud hands out other hosts under its own domain.
 const live = []
 try {
  const {host, hostname, protocol} = new URL(process.env.LIVEKIT_URL)
  const secure = /^(wss|https):$/.test(protocol)
  live.push(...(secure ? ['wss://' + host, 'https://' + host] : ['ws://' + host, 'http://' + host]))
  if (hostname.endsWith('.livekit.cloud')) live.push('wss://*.livekit.cloud', 'https://*.livekit.cloud')
 } catch { /* No live class service is set. */ }
 return [
  "default-src 'self'",
  "script-src 'self'",
  // React writes style attributes, and LiveKit adds a style element.
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  ['connect-src', "'self'", ...live].join(' '),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
 ].join('; ')
}

/** Goes before every route, so the API answers carry the headers too. */
export function secure(app) {
 app.disable('x-powered-by')
 const policy = contentPolicy()
 app.use((req, res, next) => {
  // Cloudflare says how the visitor connected. Without that header (health checks, this PC) nothing is redirected.
  const visitor = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || /"scheme":"(\w+)"/.exec(String(req.headers['cf-visitor'] || ''))?.[1]
  if (visitor === 'http' && isPublicHttps()) return res.redirect(['GET', 'HEAD'].includes(req.method) ? 301 : 308, siteOrigin() + req.originalUrl)
  res.set({
   'Content-Security-Policy': policy,
   'X-Content-Type-Options': 'nosniff',
   'X-Frame-Options': 'DENY',
   'Referrer-Policy': 'strict-origin-when-cross-origin',
   'Permissions-Policy': 'camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=()',
  })
  if (isPublicHttps()) res.set('Strict-Transport-Security', 'max-age=31536000')
  next()
 })
}

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c])
/** Same rule as localPath() in src/lib/route.ts: the page's own language has no prefix. */
const address = (page, lang) => (lang === page.lang ? page.path : '/' + lang + (page.path === '/' ? '' : page.path))

function find(pathname) {
 const match = /^\/(ar|en)(?=\/|$)/.exec(pathname)
 const path = (match ? pathname.slice(3) : pathname) || '/'
 return {lang: match?.[1], path}
}

/** Other addresses people use for our pages: /sa, /sa/qudurat-tutors, /uae/igcse-tutors. They lead to the one real page. */
function alias(path) {
 const inner = /^\/(?:sa|ksa|uae|qatar|kuwait|oman|bahrain)(\/[a-z-]+)$/.exec(path)?.[1]
 return pages.find((p) => p.path === (path === '/sa' ? '/ksa' : inner))
}

const PUBLIC_TUTOR = () => `t.is_active AND t.is_verified ${demoFilter('t')} AND (t.application_id IS NULL OR EXISTS (SELECT FROM tutor_applications a WHERE a.id = t.application_id AND a.status = 'accepted'))`

export function web(app, db) {
 const file = root + 'dist/index.html'
 if (!existsSync(file)) throw Error('dist/index.html is missing. Run "npm run build" first.')
 const shell = readFileSync(file, 'utf8')
 const [before, rest] = shell.split(/<!-- page-head:[^>]*-->/)
 const after = rest?.split('<!-- /page-head -->')[1]
 if (!after) throw Error('dist/index.html has no page-head marks')

 const originOf = (req) => siteOrigin() || `${req.protocol}://${req.get('host')}`

 async function tutorPage(slug) {
  const {rows: [t]} = await db.query(`SELECT t.full_name, t.full_name_ar, t.bio_en, t.bio_ar, t.languages FROM tutors t WHERE t.slug = $1 AND ${PUBLIC_TUTOR()}`, [slug])
  if (!t) return null
  const ar = t.full_name_ar || t.full_name
  return {
   path: '/tutors/' + slug, lang: 'en',
   title: {en: `${t.full_name}, online tutor | ${NAME.en}`, ar: `${ar}، معلم عبر الإنترنت | ${NAME.ar}`},
   description: {en: t.bio_en || `Lessons online with ${t.full_name}. The first assessment is free.`, ar: t.bio_ar || `حصص عبر الإنترنت مع ${ar}. التقييم الأول مجاني.`},
   person: t,
  }
 }

 async function facts(page, lang, origin, url) {
  const organisation = {'@type': 'EducationalOrganization', '@id': origin + '/#organization', name: NAME.en, alternateName: NAME.ar, url: origin + '/', logo: origin + '/apple-touch-icon.png'}
  const items = [organisation, {'@type': 'WebPage', '@id': url, url, name: page.title[lang], description: page.description[lang], inLanguage: lang, publisher: {'@id': organisation['@id']}}]
  if (page.person) items.push({'@type': 'Person', name: page.person.full_name, jobTitle: 'Online tutor', knowsLanguage: page.person.languages, url, worksFor: {'@id': organisation['@id']}})
  if (page.path === '/academy') {
   const {rows} = await db.query(`SELECT c.title, c.overview, c.title_ar, c.overview_ar, b.price_sar, b.starts_at, (SELECT count(*)::int FROM batch_sessions WHERE batch_id = b.id) AS lessons
    FROM course_batches b JOIN courses c ON c.id = b.course_id JOIN batch_instructors i ON i.batch_id = b.id JOIN tutors t ON t.id = i.tutor_id
    WHERE b.invite IS NULL AND NOT b.closed AND b.starts_at > now() ${demoFilter('t')} ORDER BY b.starts_at LIMIT 20`)
   for (const c of rows) items.push({
    '@type': 'Course', name: (lang === 'ar' && c.title_ar) || c.title, description: (lang === 'ar' && c.overview_ar) || c.overview, provider: {'@id': organisation['@id']},
    offers: {'@type': 'Offer', category: c.price_sar ? 'Paid' : 'Free', price: c.price_sar, priceCurrency: 'SAR', url},
    hasCourseInstance: {'@type': 'CourseInstance', courseMode: 'Online', startDate: c.starts_at.toISOString(), courseWorkload: `PT${c.lessons}H`},
   })
  }
  return {'@context': 'https://schema.org', '@graph': items}
 }

 async function render(req, page, lang) {
  const origin = originOf(req), ar = lang === 'ar'
  const html = before.replace(/<html lang="\w+" dir="\w+"/, `<html lang="${lang}" dir="${ar ? 'rtl' : 'ltr'}"`)
  if (!page) return html + `<title>${ar ? 'الصفحة غير موجودة' : 'Page not found'} | ${NAME[lang]}</title>\n<meta name="description" content="">\n<meta name="robots" content="noindex">` + after
  const url = origin + address(page, lang), title = escape(page.title[lang]), text = escape(page.description[lang].slice(0, 300))
  const data = JSON.stringify(await facts(page, lang, origin, url)).replace(/</g, '\\u003c')
  const link = (code) => `<link rel="alternate" hreflang="${code}" href="${escape(origin + address(page, code === 'x-default' ? page.lang : code))}">`
  return html + [
   `<title>${title}</title>`,
   `<meta name="description" content="${text}">`,
   `<link rel="canonical" href="${escape(url)}">`,
   ...['en', 'ar', 'x-default'].map(link),
   '<meta property="og:type" content="website">',
   `<meta property="og:site_name" content="${NAME[lang]}">`,
   `<meta property="og:title" content="${title}">`,
   `<meta property="og:description" content="${text}">`,
   `<meta property="og:url" content="${escape(url)}">`,
   `<meta property="og:image" content="${escape(origin)}/og.png">`,
   '<meta property="og:image:width" content="1200">',
   '<meta property="og:image:height" content="630">',
   `<meta property="og:locale" content="${ar ? 'ar_SA' : 'en_GB'}">`,
   `<meta property="og:locale:alternate" content="${ar ? 'en_GB' : 'ar_SA'}">`,
   '<meta name="twitter:card" content="summary_large_image">',
   `<meta name="twitter:title" content="${title}">`,
   `<meta name="twitter:description" content="${text}">`,
   `<meta name="twitter:image" content="${escape(origin)}/og.png">`,
   `<script type="application/ld+json">${data}</script>`,
  ].join('\n    ') + after
 }

 app.use('/api', (_req, res) => res.status(404).json({error: 'Not found'}))
 app.get('/robots.txt', (req, res) => res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(`User-agent: *\nDisallow: /api/\n\nSitemap: ${originOf(req)}/sitemap.xml\n`))
 app.get('/sitemap.xml', async (req, res) => {
  const origin = originOf(req)
  const {rows} = await db.query(`SELECT t.slug FROM tutors t WHERE ${PUBLIC_TUTOR()} ORDER BY t.slug LIMIT 5000`)
  const all = [...pages, ...rows.map((t) => ({path: '/tutors/' + t.slug, lang: 'en'}))]
  const body = all.flatMap((page) => [page.lang, other[page.lang]].map((lang) => {
   const alternates = ['en', 'ar'].map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${escape(origin + address(page, l))}"/>`).join('')
   return `<url><loc>${escape(origin + address(page, lang))}</loc>${alternates}</url>`
  }))
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600')
   .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body.join('\n')}\n</urlset>\n`)
 })
 app.get('/index.html', (_req, res) => res.redirect(301, '/'))
 // index: the home page goes through render(). dotfiles: .htaccess in dist is for Apache hosting and is never sent.
 app.use(express.static(root + 'dist', {
  index: false, redirect: false, dotfiles: 'ignore',
  setHeaders: (res, path) => res.set('Cache-Control', /[\\/]assets[\\/]/.test(path) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'),
 }))
 app.use(async (req, res, next) => {
  if (!['GET', 'HEAD'].includes(req.method)) return next()
  // A file that is not there, or a hidden file. The app shell would only confuse the browser here.
  if (/(^|\/)\.|\.\w+$/.test(req.path)) return res.status(404).type('text/plain').send('Not found')
  if (req.path !== '/' && req.path.endsWith('/')) return res.redirect(301, req.path.replace(/^\/+/, '/').replace(/\/+$/, '') + req.originalUrl.slice(req.path.length) || '/')
  const {lang, path} = find(req.path)
  let page = pages.find((p) => p.path === path)
  const moved = !page && alias(path)
  if (moved) return res.redirect(301, address(moved, lang || moved.lang) + req.originalUrl.slice(req.path.length))
  const slug = /^\/tutors\/([a-z0-9-]{1,120})$/.exec(path)?.[1]
  if (slug) page = await tutorPage(slug)
  const shown = lang || page?.lang || 'en'
  // /en/uae and /uae are the same page. Keep one address.
  if (page && lang === page.lang) return res.redirect(301, address(page, lang) + req.originalUrl.slice(req.path.length))
  res.status(page ? 200 : 404).type('html').set('Cache-Control', 'no-cache').send(await render(req, page, shown))
 })
}
