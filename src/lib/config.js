const env = import.meta.env

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

/** Sin claves de Firebase la web arranca en modo demo (datos locales del navegador). */
export const IS_DEMO = !firebaseConfig.apiKey || !firebaseConfig.projectId

export const STORE_ID = env.VITE_STORE_ID || 'mily'
// El correo real del super admin NO va en el código de la web (el repo es público):
// vive solo en las reglas generadas por `npm run configurar`. Aquí solo el de la demo.
export const SUPERADMIN_EMAIL = IS_DEMO ? 'admin@demo.com' : ''
export const RECAPTCHA_SITE_KEY = env.VITE_RECAPTCHA_SITE_KEY || ''

/** Minutos sin actividad antes de pedir la contraseña otra vez. */
export const IDLE_MINUTES = 60

export const ROLES = {
  admin: { label: 'Administradora', desc: 'Catálogo, pedidos y ajustes de la tienda' },
  editor: { label: 'Jefe / Editor', desc: 'Catálogo y todos los pedidos (si tiene permiso)' },
  vendedor: { label: 'Ejecutivo', desc: 'Solo los pedidos asignados a él/ella' },
}

export const ORDER_STATUS = {
  nuevo: { label: 'Nuevo', color: '#3a9be0', icon: '✨' },
  confirmado: { label: 'Confirmado', color: '#7b6cf0', icon: '💜' },
  comprado: { label: 'Comprado en Oopbuy', color: '#c56cf0', icon: '🛍️' },
  en_camino: { label: 'En camino', color: '#f0a33a', icon: '✈️' },
  listo: { label: 'Listo para entregar', color: '#2fb889', icon: '🎀' },
  entregado: { label: 'Entregado', color: '#1f8f68', icon: '🌸' },
  cancelado: { label: 'Cancelado', color: '#e0607e', icon: '✖' },
}

export const PRODUCT_STATUS = {
  disponible: { label: 'Disponible', tone: 'ok' },
  encargo: { label: 'Por encargo', tone: 'info' },
  agotado: { label: 'Agotado', tone: 'muted' },
}
