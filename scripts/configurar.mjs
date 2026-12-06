// Escribe tu correo de super admin (VITE_SUPERADMIN_EMAIL en .env) dentro de
// firestore.rules y storage.rules, y tu dominio (VITE_PUBLIC_URL) en cors.json.
// Uso:  npm run configurar
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

if (!existsSync('.env')) {
  console.error('No encontré .env — copia .env.example como .env y llénalo primero.')
  process.exit(1)
}
const env = Object.fromEntries(
  readFileSync('.env', 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.trim().startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()])
)
const email = (env.VITE_SUPERADMIN_EMAIL || '').toLowerCase()
if (!/^[^@\s']+@[^@\s']+\.[^@\s']+$/.test(email)) {
  console.error('VITE_SUPERADMIN_EMAIL no es un correo válido en .env')
  process.exit(1)
}
for (const file of ['firestore.rules', 'storage.rules']) {
  const txt = readFileSync(file, 'utf8')
  const out = txt.replace(/isSuper\(\) \{ return verified\(\) && myEmail\(\) == '[^']*'; \}/,
    `isSuper() { return verified() && myEmail() == '${email}'; }`)
  writeFileSync(file, out)
  console.log(`✔ ${file}: super admin = ${email}`)
}
const url = (env.VITE_PUBLIC_URL || '').replace(/\/$/, '')
if (url) {
  const cors = JSON.parse(readFileSync('cors.json', 'utf8'))
  cors[0].origin = [url, 'http://localhost:5173']
  writeFileSync('cors.json', JSON.stringify(cors, null, 2) + '\n')
  console.log(`✔ cors.json: ${url}`)
}
console.log('\nSiguiente paso:  npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage')
