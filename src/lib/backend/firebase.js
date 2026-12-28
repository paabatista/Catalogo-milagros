// Backend real: Firebase Auth + Firestore + App Check, y fotos en Vercel Blob (gratis)
import { uploadPresigned } from '@vercel/blob/client'
import { initializeApp } from 'firebase/app'
import { getToken, initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut as fbSignOut,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
} from 'firebase/auth'
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore'
import { firebaseConfig, RECAPTCHA_SITE_KEY } from '../config'
import { compressImage } from '../images'

const app = initializeApp(firebaseConfig)

// App Check (reCAPTCHA v3 invisible). En la consola empieza en "Supervisión";
// cuando todo funcione, pásalo a "Aplicar" para Firestore y Authentication.
let appCheck = null
if (RECAPTCHA_SITE_KEY) {
  if (import.meta.env.DEV) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true
  appCheck = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  })
}

const auth = getAuth(app)
auth.languageCode = 'es'
const db = getFirestore(app)

// Si se entró con Google por redirección, completa el perfil al volver
getRedirectResult(auth)
  .then((r) => r?.user && ensureCustomerProfile(r.user))
  .catch(() => {})

/** Crea el perfil de cliente la primera vez que alguien entra con Google. */
async function ensureCustomerProfile(u) {
  try {
    const refDoc = doc(db, 'customers', u.uid)
    if ((await getDoc(refDoc)).exists()) return
    await setDoc(refDoc, {
      name: (u.displayName || u.email?.split('@')[0] || 'Cliente').slice(0, 80),
      phone: (u.phoneNumber || '').slice(0, 25),
      email: (u.email || '').toLowerCase(),
      createdAt: serverTimestamp(),
    })
  } catch {
    /* el perfil es opcional: se completa al hacer el primer pedido */
  }
}

/** Token de sesión (+ App Check) que el servidor usa para verificar permisos. */
async function authPayload() {
  if (!auth.currentUser) throw Object.assign(new Error('Inicia sesión'), { code: 'permission-denied' })
  const idToken = await auth.currentUser.getIdToken()
  const appCheckToken = appCheck ? (await getToken(appCheck).catch(() => null))?.token || '' : ''
  return { idToken, appCheckToken }
}

const sortBy = (arr, fn) => [...arr].sort(fn)
const snapList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }))
const ms = (v) => (v?.toMillis ? v.toMillis() : typeof v === 'number' ? v : 0)

function mapUser(u) {
  if (!u) return null
  return { uid: u.uid, email: (u.email || '').toLowerCase(), emailVerified: u.emailVerified, displayName: u.displayName || '' }
}

export const backend = {
  mode: 'firebase',

  // ---------------- Auth ----------------
  onAuth(cb) {
    return onAuthStateChanged(auth, (u) => cb(mapUser(u)))
  },
  async signIn(email, password) {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
    return mapUser(cred.user)
  },
  async signUp({ name, email, password, phone }) {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
    await updateProfile(cred.user, { displayName: name })
    await setDoc(doc(db, 'customers', cred.user.uid), {
      name,
      phone: phone || '',
      email: email.trim().toLowerCase(),
      createdAt: serverTimestamp(),
    })
    sendEmailVerification(cred.user).catch(() => {})
    return mapUser(cred.user)
  },
  /** Entrar con Google (ventana emergente; si el navegador la bloquea, redirige). */
  async signInWithGoogle() {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    let cred
    try {
      cred = await signInWithPopup(auth, provider)
    } catch (e) {
      if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, provider)
        return null
      }
      throw e
    }
    await ensureCustomerProfile(cred.user)
    return mapUser(cred.user)
  },
  signOut() {
    return fbSignOut(auth)
  },
  resetPassword(email) {
    return sendPasswordResetEmail(auth, email.trim())
  },
  async resendVerification() {
    if (auth.currentUser) await sendEmailVerification(auth.currentUser)
  },
  /** Recarga el usuario y fuerza un token nuevo (para que las reglas vean email_verified). */
  async reloadUser() {
    if (!auth.currentUser) return null
    await auth.currentUser.reload()
    await auth.currentUser.getIdToken(true)
    return mapUser(auth.currentUser)
  },
  async getStaff(email) {
    if (!email) return null
    try {
      const s = await getDoc(doc(db, 'staff', email.toLowerCase()))
      return s.exists() ? { id: s.id, ...s.data() } : null
    } catch {
      return null
    }
  },
  /**
   * ¿Es super admin? Las reglas solo dejan listar `staff` completo al super admin,
   * así la web lo sabe sin tener el correo escrito en su código.
   */
  async checkSuper() {
    try {
      await getDocs(query(collection(db, 'staff'), limit(1)))
      return true
    } catch {
      return false
    }
  },
  async getCustomer(uid) {
    try {
      const s = await getDoc(doc(db, 'customers', uid))
      return s.exists() ? s.data() : null
    } catch {
      return null
    }
  },
  async saveCustomer(uid, data) {
    const existing = await this.getCustomer(uid)
    await setDoc(
      doc(db, 'customers', uid),
      existing ? { ...data, updatedAt: serverTimestamp() } : { ...data, createdAt: serverTimestamp() },
      { merge: true }
    )
  },

  // ---------------- Tiendas ----------------
  subscribeStore(storeId, cb, onErr) {
    return onSnapshot(
      doc(db, 'stores', storeId),
      (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null),
      onErr
    )
  },
  updateStore(storeId, patch) {
    return updateDoc(doc(db, 'stores', storeId), { ...patch, updatedAt: serverTimestamp() })
  },
  createStore(storeId, data) {
    return setDoc(doc(db, 'stores', storeId), {
      ordersEnabled: true,
      orderMode: 'ambos',
      publicCatalog: true,
      currency: 'USD',
      cnyRate: 0.14,
      usdRate: 1,
      eurRate: 1.16,
      ...data,
      updatedAt: serverTimestamp(),
    })
  },
  async listStores() {
    return snapList(await getDocs(collection(db, 'stores')))
  },

  // ---------------- Secciones ----------------
  subscribeSections(storeId, cb, onErr) {
    return onSnapshot(
      collection(db, 'stores', storeId, 'sections'),
      (snap) => cb(sortBy(snapList(snap), (a, b) => (a.order ?? 0) - (b.order ?? 0))),
      onErr
    )
  },
  async saveSection(storeId, data, id) {
    const clean = { name: data.name, emoji: data.emoji || '', order: Number(data.order) || 0, active: !!data.active, parentId: data.parentId || null, updatedAt: serverTimestamp() }
    if (data.tone) clean.tone = data.tone
    if (id) await setDoc(doc(db, 'stores', storeId, 'sections', id), clean)
    else await addDoc(collection(db, 'stores', storeId, 'sections'), clean)
  },
  deleteSection(storeId, id) {
    return deleteDoc(doc(db, 'stores', storeId, 'sections', id))
  },

  // ---------------- Productos ----------------
  subscribeProducts(storeId, { all = false } = {}, cb, onErr) {
    const col = collection(db, 'stores', storeId, 'products')
    const q = all ? col : query(col, where('active', '==', true))
    return onSnapshot(q, (snap) => cb(sortBy(snapList(snap), (a, b) => ms(b.createdAt) - ms(a.createdAt))), onErr)
  },
  async getProduct(storeId, id) {
    try {
      const s = await getDoc(doc(db, 'stores', storeId, 'products', id))
      return s.exists() ? { id: s.id, ...s.data() } : null
    } catch {
      return null
    }
  },
  async saveProduct(storeId, data, id, uid) {
    if (id) {
      await updateDoc(doc(db, 'stores', storeId, 'products', id), { ...data, updatedAt: serverTimestamp() })
      return id
    }
    const r = await addDoc(collection(db, 'stores', storeId, 'products'), {
      ...data,
      createdBy: uid || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return r.id
  },
  async deleteProduct(storeId, product) {
    await deleteDoc(doc(db, 'stores', storeId, 'products', product.id))
    deleteDoc(doc(db, 'stores', storeId, 'productCosts', product.id)).catch(() => {})
    this.deleteImages(storeId, product.images).catch(() => {})
  },
  async getProductCost(storeId, id) {
    try {
      const s = await getDoc(doc(db, 'stores', storeId, 'productCosts', id))
      return s.exists() ? s.data() : null
    } catch {
      return null
    }
  },
  saveProductCost(storeId, id, data) {
    return setDoc(doc(db, 'stores', storeId, 'productCosts', id), { ...data, updatedAt: serverTimestamp() })
  },
  /**
   * Costos privados. Los ajustes de la calculadora viven en productCosts/_ajustes
   * porque el documento de la tienda es público y ahí se vería tu ganancia.
   */
  subscribeCosts(storeId, cb, onErr) {
    return onSnapshot(
      collection(db, 'stores', storeId, 'productCosts'),
      (snap) => {
        const { _ajustes, ...costs } = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]))
        cb({ costs, pricing: _ajustes || null })
      },
      onErr
    )
  },
  savePricing(storeId, data) {
    return setDoc(doc(db, 'stores', storeId, 'productCosts', '_ajustes'), { ...data, updatedAt: serverTimestamp() })
  },
  /**
   * Sube la foto a Vercel Blob en dos tamaños: grande (ficha del producto) y
   * miniatura (catálogo), para gastar poco espacio y poca transferencia.
   */
  async uploadProductImage(storeId, file, onProgress) {
    const [full, thumb] = await Promise.all([compressImage(file, 1400, 0.82), compressImage(file, 520, 0.78)])
    const clientPayload = JSON.stringify({ ...(await authPayload()), storeId })
    // Nombre único (fecha + aleatorio) para que nadie adivine ni pise otra foto
    const rnd = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(36).padStart(2, '0')).join('')
    const base = `stores/${storeId}/products/${Date.now()}-${rnd}`
    const ext = (f) => (f.type === 'image/webp' ? 'webp' : (f.name.split('.').pop() || 'jpg').toLowerCase())
    const opts = { access: 'public', handleUploadUrl: '/api/upload-image', clientPayload }
    let big, small
    try {
      ;[big, small] = await Promise.all([
        uploadPresigned(`${base}.${ext(full)}`, full, { ...opts, contentType: full.type, onUploadProgress: (p) => onProgress?.(p.percentage / 100) }),
        uploadPresigned(`${base}-mini.${ext(thumb)}`, thumb, { ...opts, contentType: thumb.type }),
      ])
    } catch (err) {
      // La librería solo dice "Failed to retrieve…": preguntamos al servidor el motivo real
      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'blob.generate-presigned-url', payload: { pathname: `${base}-check.webp`, clientPayload, multipart: false } }),
      }).catch(() => null)
      const reason = res && !res.ok ? (await res.json().catch(() => ({}))).error : ''
      throw reason ? new Error(`No se pudo subir la foto: ${reason}`) : err
    }
    return { url: big.url, thumb: small.url, path: '' }
  },
  /** Borra fotos de Vercel Blob (el servidor verifica que seas del equipo). */
  async deleteImages(storeId, images) {
    const urls = (images || []).flatMap((i) => [i.url, i.thumb]).filter((u) => u && u.startsWith('https://'))
    if (!urls.length) return
    // El servidor acepta 40 enlaces por llamada (20 fotos = 40 archivos)
    for (let i = 0; i < urls.length; i += 40) {
      const res = await fetch('/api/delete-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...(await authPayload()), storeId, urls: urls.slice(i, i + 40) }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'No se pudo borrar la foto')
    }
  },

  // ---------------- Pedidos ----------------
  async createOrder(storeId, order) {
    const r = await addDoc(collection(db, 'stores', storeId, 'orders'), {
      ...order,
      status: 'nuevo',
      assignedTo: null,
      unreadStaff: true,
      unreadCustomer: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return r.id
  },
  /** scope: 'all' (admin/jefe) | 'assigned' (ejecutivo) | 'mine' (cliente) */
  subscribeOrders(storeId, { scope, uid, email }, cb, onErr) {
    const col = collection(db, 'stores', storeId, 'orders')
    let q
    if (scope === 'all') q = query(col, orderBy('createdAt', 'desc'), limit(300))
    else if (scope === 'assigned') q = query(col, where('assignedTo', '==', email))
    else q = query(col, where('customerUid', '==', uid))
    return onSnapshot(q, (snap) => cb(sortBy(snapList(snap), (a, b) => ms(b.createdAt) - ms(a.createdAt))), onErr)
  },
  subscribeOrder(storeId, id, cb, onErr) {
    return onSnapshot(doc(db, 'stores', storeId, 'orders', id), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), onErr)
  },
  updateOrder(storeId, id, patch) {
    return updateDoc(doc(db, 'stores', storeId, 'orders', id), { ...patch, updatedAt: serverTimestamp() })
  },
  /** Elimina el pedido y todo su chat (solo administradora / super admin). */
  async deleteOrder(storeId, orderId) {
    const msgs = await getDocs(collection(db, 'stores', storeId, 'orders', orderId, 'messages'))
    const refs = msgs.docs.map((d) => d.ref)
    for (let i = 0; i < refs.length; i += 400) {
      const batch = writeBatch(db)
      refs.slice(i, i + 400).forEach((r) => batch.delete(r))
      await batch.commit()
    }
    await deleteDoc(doc(db, 'stores', storeId, 'orders', orderId))
  },
  subscribeMessages(storeId, orderId, cb, onErr) {
    const q = query(collection(db, 'stores', storeId, 'orders', orderId, 'messages'), orderBy('createdAt', 'asc'), limit(500))
    return onSnapshot(q, (snap) => cb(snapList(snap)), onErr)
  },
  async sendMessage(storeId, orderId, { text, senderUid, senderName, fromStaff }) {
    await addDoc(collection(db, 'stores', storeId, 'orders', orderId, 'messages'), {
      text,
      senderUid,
      senderName: senderName || '',
      fromStaff: !!fromStaff,
      createdAt: serverTimestamp(),
    })
    await updateDoc(doc(db, 'stores', storeId, 'orders', orderId), {
      lastMessage: text.slice(0, 120),
      lastMessageAt: serverTimestamp(),
      unreadStaff: !fromStaff,
      unreadCustomer: !!fromStaff,
      updatedAt: serverTimestamp(),
    })
  },

  // ---------------- Equipo ----------------
  /** Super admin: todo el equipo. Admin de tienda: pasa storeId para ver solo el suyo. */
  subscribeStaff(cb, onErr, storeId) {
    const col = collection(db, 'staff')
    const q = storeId ? query(col, where('storeId', '==', storeId)) : col
    return onSnapshot(q, (snap) => cb(snapList(snap)), onErr)
  },
  saveStaff(email, data) {
    return setDoc(doc(db, 'staff', email.trim().toLowerCase()), { ...data, updatedAt: serverTimestamp() }, { merge: true })
  },
  deleteStaff(email) {
    return deleteDoc(doc(db, 'staff', email))
  },
}
