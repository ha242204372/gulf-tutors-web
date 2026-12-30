import {useEffect, useState} from 'react'
import {readRoute, type Route} from './route'

export function useRoute(): Route {
 const [route, set] = useState(readRoute)
 useEffect(() => {
  const changed = () => set(readRoute())
  window.addEventListener('hashchange', changed)
  return () => window.removeEventListener('hashchange', changed)
 }, [])
 return route
}

/** The browser title and description of the page on screen. null leaves them to a component further down. The server sends the same for the first page. */
export function useHead(title: string | null, description?: string, missing = false) {
 useEffect(() => {
  if (title === null) return
  document.title = title
  const meta = document.querySelector('meta[name="description"]')
  if (meta && description) meta.setAttribute('content', description)
  document.querySelector('link[rel="canonical"]')?.setAttribute('href', location.origin + location.pathname)
  let robots = document.querySelector('meta[name="robots"]')
  if (missing && !robots) {
   robots = document.head.appendChild(document.createElement('meta'))
   robots.setAttribute('name', 'robots')
  }
  if (missing) robots?.setAttribute('content', 'noindex')
  else robots?.remove()
 })
}
