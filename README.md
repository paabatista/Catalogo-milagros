# 🌸 Catálogo Mily

Catálogo web para mostrar y vender productos traídos de **Oopbuy**. Diseño glass celeste, florecitas que siguen al mouse, carrito, pedidos por **WhatsApp** y chat interno.

**Stack:** React + Vite (webapp) · GitHub · Vercel (hosting) · Firebase en plan gratis Spark (Auth, Firestore, App Check) · **Vercel Blob** para las fotos (gratis)

---

## ✨ Qué incluye

**Para los clientes**
- Catálogo público con secciones (Mujer, Hombre, Deportivo…), búsqueda, filtros, ofertas y orden por precio
- Ficha de producto con galería, tallas, colores, estado (Disponible / Por encargo con días de llegada / Agotado)
- Favoritos 💙 y botón para compartir el producto
- Carrito → crear cuenta / iniciar sesión → **Procesar pedido**:
  - se guarda en el panel
  - botón **Enviar por WhatsApp** con el detalle (productos, tallas, cantidades, total y links de las fotos)
  - en celular, botón **Enviar con fotos** (abre el menú Compartir con las imágenes reales)
  - **Mis pedidos**: seguimiento del estado + **chat con la tienda**

**Para Mily (panel `/admin`)**
- Resumen: productos, pedidos nuevos, vendido del mes
- Productos: subir fotos (arrastrar y soltar, se optimizan solas), precios, “precio antes”, tallas, colores, destacar, ocultar
- 🧮 **Calculadora de costos** privada: producto + envío a Miami por lote + casillero a Panamá + aduana + comisión + imprevistos → costo real y precio sugerido. La lista de productos avisa cuáles se venden con pérdida. Tarifas en Ajustes (guardadas en `productCosts/_ajustes`, nunca públicas)
- Secciones con emoji, ordenar y ocultar
- Pedidos: estados (Nuevo → Confirmado → Comprado en Oopbuy → En camino → Listo → Entregado), asignar a un ejecutivo, nota interna, chat, botón para escribir al cliente por WhatsApp
- Ajustes: WhatsApp de la tienda, anuncio, pausar pedidos, modo de pedidos (WhatsApp / chat / ambos), catálogo público o privado, tasa ¥, envío por kg, margen

**Para ti (super admin)** — pestaña **Equipo**: invitar correos, rol, tienda, permiso de ver pedidos, activar/desactivar, crear tiendas.

---

## 🧪 Probar ya (modo demo)

Sin configurar nada, la web arranca en **modo demo** (datos de ejemplo guardados solo en tu navegador):

```powershell
npm install
npm run dev
```

Abre http://localhost:5173 · Contraseña de todas las cuentas demo: `demo1234`

| Cuenta | Rol |
|---|---|
| admin@demo.com | Super admin |
| mily@demo.com | Administradora |
| cliente@demo.com | Cliente |

---

## 🔥 Configurar Firebase (una sola vez)

1. Crea un proyecto en https://console.firebase.google.com (el plan gratis **Spark** alcanza; no hace falta Blaze).
2. **Authentication → Sign-in method** → activa **Correo/contraseña**.
   - En **Settings → Password policy** exige mínimo 8 caracteres.
   - En **Settings → Authorized domains** deja solo `localhost` y tu dominio de Vercel.
3. **Firestore Database** → crear (modo producción).
4. Las fotos **no** usan Firebase Storage: van a **Vercel Blob** (paso 8).
5. **Configuración del proyecto → Tus apps → Web** → copia la config.
6. Copia `.env.example` como `.env` y llénalo (incluye `SUPERADMIN_EMAIL` con tu correo: no se sube a GitHub ni va en la web).
7. Escribe tu correo dentro de las reglas y publícalas:
   ```powershell
   npm run configurar
   ```
   ```powershell
   npx firebase-tools login
   ```
   ```powershell
   npx firebase-tools use --add
   ```
   ```powershell
   npx firebase-tools deploy --only firestore:rules,firestore:indexes
   ```
   (o todo junto: `npm run deploy:reglas`)
8. **Fotos en Vercel Blob**: en Vercel → tu proyecto → **Storage** → **Create Database** → **Blob** → conéctalo al proyecto. Vercel agrega solo la variable `BLOB_READ_WRITE_TOKEN`. Luego **Redeploy**.
   - Las fotos se suben directo del navegador a Blob; la función `/api/upload-image` solo firma la subida si Firebase confirma que eres del equipo de esa tienda (admin/editor o super admin).
   - Cada foto se guarda en 2 tamaños: grande (ficha) y miniatura (catálogo), optimizadas en WebP.
   - Para probar subidas en tu PC usa `npx vercel dev` (con `npm run dev` las funciones `/api` no corren).
9. **App Check**: en la consola → App Check → registra la app web con **reCAPTCHA v3**, pega la clave de sitio en `VITE_RECAPTCHA_SITE_KEY`. Déjalo en **Supervisión** y cuando veas que todo funciona, pásalo a **Aplicar** (Firestore y Authentication).

### Primer arranque
1. Entra a la web → **Crear cuenta** con tu correo de super admin → verifica el correo.
2. En la portada aparece **Crear tienda “mily”** → tócalo.
3. Panel → **Equipo** → invita el correo de Mily como **Administradora** con “Puede ver pedidos”.
4. Mily crea su cuenta con ese correo, lo verifica, y ya ve el panel 🛠️.

---

## 🚀 GitHub + Vercel

```powershell
git add .
```
```powershell
git commit -m "Catálogo Mily"
```
Sube el repo a GitHub, y en https://vercel.com → **Add New Project** → importa el repo (Vercel detecta Vite). En **Environment Variables** pega las mismas variables de tu `.env`. Cada `git push` publica solo.

> `.env` nunca se sube (está en `.gitignore`). Las claves `VITE_FIREBASE_*` son públicas por diseño; la seguridad real está en las reglas.

---

## 🔐 Seguridad

| Capa | Qué hace |
|---|---|
| **Firebase Auth** | Correo/contraseña. El panel exige sesión **y correo verificado** |
| **Solo por invitación** | Nadie entra al panel si el super admin no creó su `staff/{correo}`. Super admin fijo en las reglas (tu correo vive solo en tu `.env` y en `.reglas/`, nunca en GitHub ni en la web) |
| **Inactividad 1 h** | Sin actividad por 1 hora (o al volver otro día) se cierra la sesión y pide contraseña |
| **Reglas Firestore** | Multi-tienda: cada persona solo ve SU tienda. Admin/Jefe ven todos los pedidos; Ejecutivo solo los asignados; cliente solo los suyos. Validan tipos y campos. Todo lo demás: **denegado** |
| **Fotos (Vercel Blob)** | Subida firmada en el servidor solo para el equipo de ESA tienda (verificado contra las reglas de Firestore con el token de la persona), solo imágenes < 5 MB; borrar solo fotos de su tienda |
| **Costos privados** | Costos de Oopbuy en `productCosts`, nunca visibles al público |
| **Headers (vercel.json)** | CSP, HSTS (preload), X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, COOP |
| **HTTPS / cifrado** | Vercel fuerza HTTPS (TLS); Firebase cifra en reposo (AES-256) |
| **Dominios** | Solo tu dominio en los dominios autorizados de Firebase Auth |
| **App Check** | reCAPTCHA v3 invisible contra bots |
| **Panel separado** | El código del panel se descarga solo si entras a `/admin` |

**Roles**
- **Administradora**: catálogo, pedidos y ajustes de su tienda
- **Jefe / Editor**: catálogo y todos los pedidos (si tiene permiso)
- **Ejecutivo**: solo los pedidos asignados a él/ella
- **Cliente**: cualquiera puede crear cuenta para pedir; nunca obtiene permisos de equipo

---

## 📦 ¿Cuánto aguanta el plan gratis de Vercel Blob?

Incluye por mes: **1 GB** guardado, **10 GB** de transferencia y **2,000** operaciones avanzadas (cada subida cuenta; borrar es gratis). Cada producto admite hasta **20 fotos**. Medido en fotos reales de la tienda (dic 2026): grande ≈ 50 KB + miniatura ≈ 13 KB, unos 65 KB por foto:

- **Espacio:** ~15,000 fotos ≈ 750 productos con 20 fotos cada uno (menos si las fotos nuevas pesan más).
- **Subidas:** ~1,000 fotos nuevas al mes (cada foto = 2 archivos) ≈ 50 productos nuevos al mes con 20 fotos, o 200 con 5. Es el límite que se alcanza primero.
- **Visitas:** abrir un producto y ver sus 20 fotos en grande gasta ~1.3 MB; 10 GB dan para unas 8,000 de esas al mes. Ver solo el catálogo gasta mucho menos.

Si se pasa, Vercel avisa por correo antes; en Hobby **no cobra**, pero Blob queda bloqueado hasta que pasen 30 días. Revisa el uso en Vercel → Usage.

## 💡 Ideas para después

- **Notificaciones** a Mily cuando entra un pedido (Cloud Functions + correo o Telegram/WhatsApp Business API)
- **Recalcular el total en el servidor** con una Cloud Function (hoy el equipo confirma el precio al aceptar el pedido)
- **Lotes de Oopbuy**: agrupar pedidos por envío y avisar a todos los clientes cuando el lote llega
- **Apartados con abono** (Yappy / transferencia) y control de saldo pendiente
- **Cupones** y precios por mayor
- **Reseñas con foto** de clientes
- **Estadísticas**: productos más vistos y más vendidos
- **Dominio propio** (ej. `catalogomily.com`) conectado en Vercel
