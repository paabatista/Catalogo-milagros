// Genera las reglas finales con tu correo de super admin SIN escribirlo en el repo.
//   firestore.rules                  -> plantilla (se suben a GitHub, sin correo)
//   .reglas/*.rules                  -> reglas con tu correo (ignoradas por git; son las que se publican)
// Uso:  npm run configurar
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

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
// Sin prefijo VITE_ a propósito: así nunca se incluye en el código de la web.
const email = (env.SUPERADMIN_EMAIL || '').toLowerCase()
if (!/^[^@\s']+@[^@\s']+\.[^@\s']+$/.test(email)) {
  console.error('SUPERADMIN_EMAIL no es un correo válido en .env')
  process.exit(1)
}
mkdirSync('.reglas', { recursive: true })
for (const file of ['firestore.rules']) {
  const txt = readFileSync(file, 'utf8')
  if (!txt.includes("'__SUPERADMIN_EMAIL__'")) {
    console.error(`${file} no tiene el marcador '__SUPERADMIN_EMAIL__'`)
    process.exit(1)
  }
  writeFileSync(`.reglas/${file}`, txt.replace("'__SUPERADMIN_EMAIL__'", `'${email}'`))
  console.log(`✔ .reglas/${file} generado (super admin configurado)`)
}
console.log('\nSiguiente paso:  npx firebase-tools deploy --only firestore:rules,firestore:indexes')
