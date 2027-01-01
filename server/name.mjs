import {readFileSync} from 'node:fs'
/** The product name, shared with the website. */
export const NAME = JSON.parse(readFileSync(new URL('../src/config/name.json', import.meta.url), 'utf8'))
