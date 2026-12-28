import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { consumeIdleFlag, useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { backend } from '../lib/backend'
import { IS_DEMO } from '../lib/config'
import { friendlyError } from '../lib/format'
import Icon from '../components/Icon'

export default function Login() {
  const { user, signIn, signUp, signInWithGoogle, loading } = useAuth()
  const { setOpen } = useCart()
  const toast = useToast()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') || ''
  const [tab, setTab] = useState('login')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', password2: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [idle] = useState(() => !!sessionStorage.getItem('mily:idleLogout'))

  useEffect(() => {
    if (idle && consumeIdleFlag()) toast('Tu sesión se cerró por inactividad. Entra de nuevo', 'info')
  }, [idle, toast])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  function goNext() {
    if (next === 'carrito') {
      nav('/')
      setTimeout(() => setOpen(true), 150)
    } else nav(next.startsWith('/') ? next : '/')
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (tab === 'login') {
        await signIn(form.email, form.password)
        goNext()
      } else if (tab === 'signup') {
        if (!form.name.trim()) throw new Error('Escribe tu nombre.')
        if (form.password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.')
        if (form.password !== form.password2) throw new Error('Las contraseñas no coinciden.')
        await signUp({ name: form.name.trim().slice(0, 80), email: form.email, phone: form.phone.trim().slice(0, 25), password: form.password })
        toast(IS_DEMO ? 'Cuenta creada' : '¡Cuenta creada! Te enviamos un correo para verificarla')
        goNext()
      } else {
        await backend.resetPassword(form.email)
        toast('Si el correo existe, te llegará un enlace para cambiar la contraseña.', 'info')
        setTab('login')
      }
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  async function google() {
    setError('')
    setBusy(true)
    try {
      const u = await signInWithGoogle()
      if (u) goNext() // si fue por redirección, la página se recarga sola
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  if (!loading && user && !busy) return <Navigate to={next.startsWith('/') ? next : '/'} replace />

  return (
    <div className="auth-wrap">
      <form className="auth-card glass stack" onSubmit={submit}>
        <div className="center">
          <img src="/favicon.svg" alt="" style={{ width: 56, height: 56, margin: '0 auto 10px', borderRadius: 18 }} />
          <h2 style={{ marginBottom: 4 }}>{tab === 'signup' ? 'Crea tu cuenta' : tab === 'reset' ? 'Recuperar contraseña' : '¡Hola de nuevo!'}</h2>
          <p className="small" style={{ margin: 0 }}>
            {tab === 'signup' ? 'Para hacer pedidos y chatear con la tienda.' : tab === 'reset' ? 'Te enviaremos un enlace a tu correo.' : 'Entra para ver tus pedidos.'}
          </p>
        </div>

        {tab !== 'reset' && (
          <div className="tabs" role="tablist">
            <button type="button" className={tab === 'login' ? 'active' : ''} onClick={() => setTab('login')}>
              Entrar
            </button>
            <button type="button" className={tab === 'signup' ? 'active' : ''} onClick={() => setTab('signup')}>
              Crear cuenta
            </button>
          </div>
        )}

        {tab !== 'reset' && (
          <>
            <button type="button" className="btn btn-google btn-block" disabled={busy} onClick={google}>
              <GoogleIcon />
              {tab === 'signup' ? 'Crear cuenta con Google' : 'Continuar con Google'}
            </button>
            <div className="divider">
              <span>o con tu correo</span>
            </div>
          </>
        )}

        {tab === 'signup' && (
          <label className="field">
            <span>Nombre</span>
            <input className="input" value={form.name} onChange={set('name')} autoComplete="name" maxLength={80} required />
          </label>
        )}
        <label className="field">
          <span>Correo</span>
          <input className="input" type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
        </label>
        {tab === 'signup' && (
          <label className="field">
            <span>WhatsApp (opcional)</span>
            <input className="input" value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" maxLength={25} placeholder="+507 6000-0000" />
          </label>
        )}
        {tab !== 'reset' && (
          <label className="field">
            <span>Contraseña</span>
            <input className="input" type="password" value={form.password} onChange={set('password')} autoComplete={tab === 'signup' ? 'new-password' : 'current-password'} minLength={tab === 'signup' ? 8 : undefined} required />
          </label>
        )}
        {tab === 'signup' && (
          <label className="field">
            <span>Repite la contraseña</span>
            <input className="input" type="password" value={form.password2} onChange={set('password2')} autoComplete="new-password" required />
          </label>
        )}

        {error && <div className="error-box">{error}</div>}

        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Un momento…' : tab === 'signup' ? 'Crear cuenta' : tab === 'reset' ? 'Enviar enlace' : 'Entrar'}
        </button>

        <div className="center">
          {tab === 'login' && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('reset')}>
              Olvidé mi contraseña
            </button>
          )}
          {tab === 'reset' && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('login')}>
              <Icon name="volver" size={16} /> Volver
            </button>
          )}
        </div>

        {IS_DEMO && (
          <div className="info-box small">
            <strong>Modo demo</strong> — contraseña <code>demo1234</code>:<br />
            Super admin: admin@demo.com · Admin (Mily): mily@demo.com · Cliente: cliente@demo.com
          </div>
        )}
      </form>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.2-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z" />
    </svg>
  )
}
