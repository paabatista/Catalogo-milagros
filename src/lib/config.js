const env = import.meta.env

// Limpia valores pegados en Vercel con espacios o comillas de más
const clean = (v) => (v || '').toString().trim().replace(/^['"]|['"]$/g, '').trim()

export const firebaseConfig = {
  apiKey: clean(env.VITE_FIREBASE_API_KEY),
  authDomain: clean(env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: clean(env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: clean(env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: clean(env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: clean(env.VITE_FIREBASE_APP_ID),
}

/** Una clave de Firebase real son 39 caracteres que empiezan por "AIza" (sin puntitos •••). */
export const API_KEY_LOOKS_WRONG = !!firebaseConfig.apiKey && !/^AIza[0-9A-Za-z_-]{35}$/.test(firebaseConfig.apiKey)
if (API_KEY_LOOKS_WRONG) {
  console.error('VITE_FIREBASE_API_KEY no es válida: cópiala completa desde Firebase → Configuración del proyecto → Tus apps.')
}

/** Sin claves de Firebase la web arranca en modo demo (datos locales del navegador). */
export const IS_DEMO = !firebaseConfig.apiKey || !firebaseConfig.projectId

export const STORE_ID = clean(env.VITE_STORE_ID) || 'mily'
// El correo real del super admin NO va en el código de la web (el repo es público):
// vive solo en las reglas generadas por `npm run configurar`. Aquí solo el de la demo.
export const SUPERADMIN_EMAIL = IS_DEMO ? 'admin@demo.com' : ''
export const RECAPTCHA_SITE_KEY = clean(env.VITE_RECAPTCHA_SITE_KEY)

/** Minutos sin actividad antes de pedir la contraseña otra vez. */
export const IDLE_MINUTES = 60

/** Máximo de fotos por producto. Si lo cambias, cambia también `images.size()` en firestore.rules. */
export const MAX_IMAGES = 20

export const ROLES = {
  admin: { label: 'Administradora', desc: 'Catálogo, pedidos y ajustes de la tienda' },
  editor: { label: 'Jefe / Editor', desc: 'Catálogo y todos los pedidos (si tiene permiso)' },
  vendedor: { label: 'Ejecutivo', desc: 'Solo los pedidos asignados a él/ella' },
}

export const ORDER_STATUS = {
  nuevo: { label: 'Nuevo', color: '#3a9be0', icon: '✨' },
  confirmado: { label: 'Confirmado', color: '#7b6cf0', icon: '💜' },
  // El cliente ve "Encargado"; solo el equipo ve que se compró en Oopbuy
  comprado: { label: 'Encargado', staffLabel: 'Comprado en Oopbuy', color: '#c56cf0', icon: '🛍️' },
  en_camino: { label: 'En camino', color: '#f0a33a', icon: '✈️' },
  listo: { label: 'Listo para entregar', color: '#2fb889', icon: '🎀' },
  entregado: { label: 'Entregado', color: '#1f8f68', icon: '🌸' },
  cancelado: { label: 'Cancelado', color: '#e0607e', icon: '✖' },
}

/** Nombre del estado: el equipo ve el detalle interno, el cliente el nombre neutro. */
export const statusLabel = (key, staff = false) => {
  const s = ORDER_STATUS[key] || ORDER_STATUS.nuevo
  return (staff && s.staffLabel) || s.label
}

export const PRODUCT_STATUS = {
  disponible: { label: 'Disponible', tone: 'ok' },
  encargo: { label: 'Por encargo', tone: 'info' },
  agotado: { label: 'Agotado', tone: 'muted' },
}
