import {loadEnv} from './load-env.mjs'
import {spawn} from 'node:child_process'
loadEnv('.env.docker.local')
if(!process.env.DATABASE_URL) throw Error('Missing local Docker configuration')
const arg=process.argv[2]
if(!['dev:all','db:setup','db:migrate'].includes(arg))throw Error('Use dev:all, db:setup or db:migrate')
const child=spawn(process.platform==='win32'?'cmd.exe':'npm',process.platform==='win32'?['/c','npm','run',arg]:['run',arg],{stdio:'inherit'})
child.on('exit',code=>process.exitCode=code??1)
