import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { consumeIdleFlag, useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { backend } from '../lib/backend'
import { IS_DEMO } from '../lib/config'
import { friendlyError } from '../lib/format'

export default function Login() {
  const { user, signIn, signUp, loading } = useAuth()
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
    if (idle && consumeIdleFlag()) toast('Tu sesión se cerró por inactividad. Entra de nuevo 🔐', 'info')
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
        toast(IS_DEMO ? '¡Cuenta creada! 🌸' : '¡Cuenta creada! Te enviamos un correo para verificarla 🌸')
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
              ← Volver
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
