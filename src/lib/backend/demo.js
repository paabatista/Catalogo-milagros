// MODO DEMO: misma interfaz que el backend de Firebase, pero todo vive en el
// localStorage de este navegador. Sirve para ver y probar la web antes de
// configurar Firebase. ¡No usar para datos reales!
import { seed } from './demoData'
import { compressImage, fileToDataUrl } from '../images'

const KEY = 'mily-demo-v1'
let data = load()
const listeners = new Set()

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* empieza de cero */
  }
  return seed()
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    console.warn('Demo: localStorage lleno (las fotos en demo ocupan espacio).')
  }
  listeners.forEach((fn) => fn())
}
window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    data = load()
    listeners.forEach((fn) => fn())
  }
})

const id = () => Math.random().toString(36).slice(2, 10)
const clone = (x) => JSON.parse(JSON.stringify(x ?? null))
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms))
const err = (code, message) => Object.assign(new Error(message), { code })

function watch(read, cb) {
  const run = () => cb(clone(read()))
  run()
  listeners.add(run)
  return () => listeners.delete(run)
}
const bucket = (name, storeId) => (data[name][storeId] ||= {})
const sortNew = (arr) => arr.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))

function currentUser() {
  const email = data.session
  const u = email && data.users[email]
  return u ? { uid: u.uid, email: u.email, emailVerified: true, displayName: u.displayName } : null
}

export const backend = {
  mode: 'demo',

  onAuth(cb) {
    let last
    return watch(currentUser, (u) => {
      const key = JSON.stringify(u)
      if (key !== last) {
        last = key
        cb(u)
      }
    })
  },
  async signIn(email, password) {
    await wait(300)
    const u = data.users[email.trim().toLowerCase()]
    if (!u || u.password !== password) throw err('auth/invalid-credential')
    data.session = u.email
    save()
    return currentUser()
  },
  async signUp({ name, email, password, phone }) {
    await wait(300)
    const e = email.trim().toLowerCase()
    if (data.users[e]) throw err('auth/email-already-in-use')
    if (password.length < 8) throw err('auth/weak-password')
    const uid = 'u-' + id()
    data.users[e] = { uid, email: e, password, displayName: name }
    data.customers[uid] = { name, phone: phone || '', email: e, createdAt: Date.now() }
    data.session = e
    save()
    return currentUser()
  },
  /** Demo: simula Google entrando como la clienta de prueba. */
  async signInWithGoogle() {
    await wait(300)
    data.session = 'cliente@demo.com'
    save()
    return currentUser()
  },
  async signOut() {
    data.session = null
    save()
  },
  async resetPassword() {
    await wait(300)
  },
  async resendVerification() {},
  async reloadUser() {
    return currentUser()
  },
  async getStaff(email) {
    return clone(data.staff[(email || '').toLowerCase()]) || null
  },
  async getCustomer(uid) {
    return clone(data.customers[uid]) || null
  },
  async saveCustomer(uid, patch) {
    data.customers[uid] = { ...(data.customers[uid] || {}), ...patch }
    save()
  },

  async checkSuper() {
    return data.session === 'admin@demo.com'
  },

  subscribeStore(storeId, cb) {
    return watch(() => data.stores[storeId] || null, cb)
  },
  async updateStore(storeId, patch) {
    data.stores[storeId] = { ...data.stores[storeId], ...patch }
    save()
  },
  async createStore(storeId, d) {
    data.stores[storeId] = { id: storeId, ordersEnabled: true, orderMode: 'ambos', publicCatalog: true, currency: 'USD', cnyRate: 0.14, usdRate: 1, eurRate: 1.16, ...d }
    save()
  },
  async listStores() {
    return clone(Object.values(data.stores))
  },

  subscribeSections(storeId, cb) {
    return watch(() => Object.values(bucket('sections', storeId)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), cb)
  },
  async saveSection(storeId, d, sid) {
    const key = sid || id()
    bucket('sections', storeId)[key] = { id: key, name: d.name, emoji: d.emoji || '', order: Number(d.order) || 0, active: !!d.active, parentId: d.parentId || null, ...(d.tone ? { tone: d.tone } : {}) }
    save()
  },
  async deleteSection(storeId, sid) {
    delete bucket('sections', storeId)[sid]
    save()
  },

  subscribeProducts(storeId, { all = false } = {}, cb) {
    return watch(() => sortNew(Object.values(bucket('products', storeId)).filter((p) => all || p.active)), cb)
  },
  async getProduct(storeId, pid) {
    return clone(bucket('products', storeId)[pid]) || null
  },
  async saveProduct(storeId, d, pid, uid) {
    await wait()
    const b = bucket('products', storeId)
    const key = pid || id()
    b[key] = pid ? { ...b[key], ...d, updatedAt: Date.now() } : { ...d, id: key, createdBy: uid || null, createdAt: Date.now(), updatedAt: Date.now() }
    save()
    return key
  },
  async deleteProduct(storeId, product) {
    delete bucket('products', storeId)[product.id]
    delete bucket('costs', storeId)[product.id]
    save()
  },
  async getProductCost(storeId, pid) {
    return clone(bucket('costs', storeId)[pid]) || null
  },
  async saveProductCost(storeId, pid, d) {
    bucket('costs', storeId)[pid] = d
    save()
  },
  subscribeCosts(storeId, cb) {
    return watch(() => {
      const { _ajustes, ...costs } = bucket('costs', storeId)
      return { costs, pricing: _ajustes || null }
    }, cb)
  },
  async savePricing(storeId, d) {
    bucket('costs', storeId)._ajustes = d
    save()
  },
  async uploadProductImage(storeId, file, onProgress) {
    const small = await compressImage(file, 900, 0.75)
    onProgress?.(0.5)
    const url = await fileToDataUrl(small)
    onProgress?.(1)
    return { url, thumb: url, path: '' }
  },
  async deleteImages() {},

  async createOrder(storeId, order) {
    await wait(300)
    const store = data.stores[storeId]
    if (store && store.ordersEnabled === false) throw err('permission-denied')
    const key = id()
    bucket('orders', storeId)[key] = { ...order, id: key, status: 'nuevo', assignedTo: null, unreadStaff: true, unreadCustomer: false, createdAt: Date.now(), updatedAt: Date.now() }
    save()
    return key
  },
  subscribeOrders(storeId, { scope, uid, email }, cb) {
    return watch(() => {
      const all = Object.values(bucket('orders', storeId))
      const f = scope === 'all' ? all : scope === 'assigned' ? all.filter((o) => o.assignedTo === email) : all.filter((o) => o.customerUid === uid)
      return sortNew(f)
    }, cb)
  },
  subscribeOrder(storeId, oid, cb) {
    return watch(() => bucket('orders', storeId)[oid] || null, cb)
  },
  async updateOrder(storeId, oid, patch) {
    const b = bucket('orders', storeId)
    b[oid] = { ...b[oid], ...patch, updatedAt: Date.now() }
    save()
  },
  async deleteOrder(storeId, oid) {
    delete bucket('orders', storeId)[oid]
    delete data.messages[oid]
    save()
  },
  subscribeMessages(storeId, oid, cb) {
    return watch(() => data.messages[oid] || [], cb)
  },
  async sendMessage(storeId, oid, { text, senderUid, senderName, fromStaff }) {
    ;(data.messages[oid] ||= []).push({ id: id(), text, senderUid, senderName, fromStaff: !!fromStaff, createdAt: Date.now() })
    const b = bucket('orders', storeId)
    b[oid] = { ...b[oid], lastMessage: text.slice(0, 120), lastMessageAt: Date.now(), unreadStaff: !fromStaff, unreadCustomer: !!fromStaff }
    save()
  },

  subscribeStaff(cb, _onErr, storeId) {
    return watch(() => Object.values(data.staff).filter((s) => !storeId || s.storeId === storeId), cb)
  },
  async saveStaff(email, d) {
    const e = email.trim().toLowerCase()
    data.staff[e] = { ...(data.staff[e] || {}), ...d, id: e }
    save()
  },
  async deleteStaff(email) {
    delete data.staff[email]
    save()
  },

  /** Solo demo: borra todo y vuelve a los datos de ejemplo. */
  resetDemo() {
    data = seed()
    save()
  },
}
