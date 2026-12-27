// Datos de ejemplo para el MODO DEMO (sin Firebase configurado).

function art(emoji, c1, c2) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<radialGradient id="r" cx=".3" cy=".25" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="600" height="750" fill="url(#g)"/><rect width="600" height="750" fill="url(#r)"/>
<circle cx="470" cy="140" r="90" fill="#fff" opacity=".25"/><circle cx="110" cy="640" r="130" fill="#fff" opacity=".18"/>
<text x="300" y="440" font-size="260" text-anchor="middle">${emoji}</text></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

const img = (emoji, c1, c2) => ({ url: art(emoji, c1, c2), path: '' })

export function seed() {
  const now = Date.now()
  const day = 86400000
  return {
    stores: {
      mily: {
        id: 'mily',
        name: 'Catálogo Mily',
        tagline: 'Moda bonita, elegida con cariño y traída para ti ✨',
        whatsapp: '50760000000',
        currency: 'USD',
        ordersEnabled: true,
        orderMode: 'ambos',
        publicCatalog: true,
        cnyRate: 0.14,
        usdRate: 1,
        eurRate: 1.16,
        instagram: '',
        announcement: '🌸 Nuevo lote llegando la próxima semana — ¡aparta el tuyo!',
      },
    },
    sections: {
      mily: {
        s1: { id: 's1', name: 'Mujer', emoji: '👗', order: 1, active: true },
        s2: { id: 's2', name: 'Hombre', emoji: '👔', order: 2, active: true },
        s3: { id: 's3', name: 'Deportivo', emoji: '🏃‍♀️', order: 3, active: true },
        s4: { id: 's4', name: 'Calzado', emoji: '👟', order: 4, active: true },
        s5: { id: 's5', name: 'Accesorios', emoji: '👜', order: 5, active: true },
      },
    },
    products: {
      mily: {
        p1: { id: 'p1', name: 'Vestido lino celeste', description: 'Vestido fresco de lino con tirantes ajustables. Ideal para playa o tarde de café.', price: 34.9, comparePrice: 45, sectionIds: ['s1'], images: [img('👗', '#bfe6ff', '#e9dcff')], sizes: ['S', 'M', 'L'], colors: ['Celeste', 'Blanco'], status: 'disponible', etaDays: 0, featured: true, active: true, tags: ['nuevo'], createdAt: now - day },
        p2: { id: 'p2', name: 'Set deportivo Seamless', description: 'Top + leggings sin costuras, tela que respira y no transparenta.', price: 29.5, comparePrice: null, sectionIds: ['s1', 's3'], images: [img('🧘‍♀️', '#c9f1ff', '#ffd9ea')], sizes: ['XS', 'S', 'M', 'L'], colors: ['Lila', 'Negro', 'Celeste'], status: 'encargo', etaDays: 15, featured: true, active: true, tags: [], createdAt: now - 2 * day },
        p3: { id: 'p3', name: 'Camisa oxford slim', description: 'Camisa de algodón corte slim, perfecta para la oficina.', price: 24, comparePrice: 30, sectionIds: ['s2'], images: [img('👔', '#d6ecff', '#cfd8ff')], sizes: ['M', 'L', 'XL'], colors: ['Azul cielo', 'Blanco'], status: 'disponible', etaDays: 0, featured: false, active: true, tags: [], createdAt: now - 3 * day },
        p4: { id: 'p4', name: 'Tenis nube blancos', description: 'Suela ultraliviana tipo nube, súper cómodos para todo el día.', price: 42, comparePrice: 55, sectionIds: ['s4', 's3'], images: [img('👟', '#e3f4ff', '#fff0d6')], sizes: ['36', '37', '38', '39', '40', '41'], colors: ['Blanco'], status: 'encargo', etaDays: 20, featured: true, active: true, tags: ['top ventas'], createdAt: now - 4 * day },
        p5: { id: 'p5', name: 'Bolso mini acolchado', description: 'Bolso de hombro acolchado con cadena dorada.', price: 19.9, comparePrice: null, sectionIds: ['s5', 's1'], images: [img('👜', '#ffe0ef', '#d9ecff')], sizes: [], colors: ['Rosa', 'Celeste', 'Crema'], status: 'disponible', etaDays: 0, featured: false, active: true, tags: [], createdAt: now - 5 * day },
        p6: { id: 'p6', name: 'Hoodie oversize', description: 'Algodón perchado, capucha doble y bolsillo canguro.', price: 27, comparePrice: 32, sectionIds: ['s2', 's3'], images: [img('🧥', '#cfe9ff', '#e4fff3')], sizes: ['S', 'M', 'L', 'XL'], colors: ['Gris', 'Azul'], status: 'disponible', etaDays: 0, featured: false, active: true, tags: [], createdAt: now - 6 * day },
        p7: { id: 'p7', name: 'Gafas de sol retro', description: 'Protección UV400, montura liviana.', price: 12.5, comparePrice: null, sectionIds: ['s5'], images: [img('🕶️', '#e8f6ff', '#ffe7cc')], sizes: [], colors: ['Negro', 'Carey'], status: 'agotado', etaDays: 0, featured: false, active: true, tags: [], createdAt: now - 7 * day },
        p8: { id: 'p8', name: 'Falda plisada midi', description: 'Falda plisada con caída suave y cintura elástica.', price: 22, comparePrice: null, sectionIds: ['s1'], images: [img('🌸', '#dff2ff', '#f6dcff')], sizes: ['S', 'M', 'L'], colors: ['Celeste', 'Rosa palo'], status: 'disponible', etaDays: 0, featured: false, active: true, tags: ['nuevo'], createdAt: now - 8 * day },
      },
    },
    costs: {
      mily: {
        p1: { costAmount: 12, costCurrency: 'USD', weightKg: 0.3 },
        p4: { costAmount: 24, costCurrency: 'USD', weightKg: 1.1 },
        p6: { costAmount: 9, costCurrency: 'USD', weightKg: 0 },
      },
    },
    orders: { mily: {} },
    messages: {},
    staff: {
      'mily@demo.com': { id: 'mily@demo.com', name: 'Mily', storeId: 'mily', role: 'admin', canSeeOrders: true, active: true },
    },
    customers: {},
    users: {
      'admin@demo.com': { uid: 'u-admin', email: 'admin@demo.com', password: 'demo1234', displayName: 'Super Admin' },
      'mily@demo.com': { uid: 'u-mily', email: 'mily@demo.com', password: 'demo1234', displayName: 'Mily' },
      'cliente@demo.com': { uid: 'u-cliente', email: 'cliente@demo.com', password: 'demo1234', displayName: 'Ana Cliente' },
    },
    session: null,
  }
}
