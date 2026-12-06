import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { backend } from '../lib/backend'
import { IDLE_MINUTES, IS_DEMO } from '../lib/config'

const AuthCtx = createContext(null)
const LAST_ACTIVE = 'mily:lastActive'
const IDLE_FLAG = 'mily:idleLogout'
const IDLE_MS = IDLE_MINUTES * 60 * 1000
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart', 'wheel']

const markActive = () => localStorage.setItem(LAST_ACTIVE, String(Date.now()))

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [staff, setStaff] = useState(null)
  const [superAdmin, setSuperAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const lastWrite = useRef(0)

  const loadStaff = useCallback(async (u) => {
    // Las reglas exigen correo verificado para cualquier permiso de equipo
    if (!u || (!u.emailVerified && !IS_DEMO)) {
      setSuperAdmin(false)
      return setStaff(null)
    }
    const [s, sup] = await Promise.all([backend.getStaff(u.email), backend.checkSuper()])
    setSuperAdmin(sup)
    setStaff(s && s.active ? s : null)
  }, [])

  useEffect(() => {
    return backend.onAuth(async (u) => {
      setUser(u)
      await loadStaff(u)
      setLoading(false)
    })
  }, [loadStaff])

  const signOut = useCallback(async (reason) => {
    if (reason === 'idle') sessionStorage.setItem(IDLE_FLAG, '1')
    localStorage.removeItem(LAST_ACTIVE)
    await backend.signOut()
  }, [])

  // ---- Cierre de sesión por inactividad (1 hora), también al volver otro día ----
  useEffect(() => {
    if (!user) return
    const last = Number(localStorage.getItem(LAST_ACTIVE) || 0)
    if (!last || Date.now() - last > IDLE_MS) {
      // Sesión vieja (p. ej. del día anterior): pedir contraseña otra vez
      signOut(last ? 'idle' : undefined)
      return
    }
    const bump = () => {
      const t = Date.now()
      if (t - lastWrite.current > 15000) {
        lastWrite.current = t
        markActive()
      }
    }
    const check = () => {
      const l = Number(localStorage.getItem(LAST_ACTIVE) || 0)
      if (Date.now() - l > IDLE_MS) signOut('idle')
    }
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, bump, { passive: true }))
    document.addEventListener('visibilitychange', check)
    const iv = setInterval(check, 30000)
    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, bump))
      document.removeEventListener('visibilitychange', check)
      clearInterval(iv)
    }
  }, [user, signOut])

  const value = useMemo(() => {
    const isSuper = !!user && superAdmin
    const role = isSuper ? 'admin' : staff?.role || null
    return {
      user,
      staff,
      loading,
      isSuper,
      isStaff: isSuper || !!staff,
      role,
      canEditCatalog: isSuper || ['admin', 'editor'].includes(staff?.role),
      canSeeOrders: isSuper || !!staff?.canSeeOrders,
      seesAllOrders: isSuper || (!!staff?.canSeeOrders && ['admin', 'editor'].includes(staff?.role)),
      isStoreAdmin: isSuper || staff?.role === 'admin',
      async signIn(email, password) {
        markActive()
        return backend.signIn(email, password)
      },
      async signInWithGoogle() {
        markActive()
        return backend.signInWithGoogle()
      },
      async signUp(data) {
        markActive()
        return backend.signUp(data)
      },
      signOut,
      async refresh() {
        const u = await backend.reloadUser()
        setUser(u)
        await loadStaff(u)
        return u
      },
    }
  }, [user, staff, superAdmin, loading, signOut, loadStaff])

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)

/** true una sola vez si la sesión se cerró por inactividad. */
export function consumeIdleFlag() {
  const v = sessionStorage.getItem(IDLE_FLAG)
  sessionStorage.removeItem(IDLE_FLAG)
  return !!v
}
