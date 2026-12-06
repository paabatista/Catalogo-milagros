import { useEffect, useRef } from 'react'

// Florecitas que nacen donde pasa el mouse (o el dedo) y se desvanecen
// flotando suavemente. Al hacer clic sale un pequeño ramillete.
const PALETTES = [
  { petal: '#ffffff', center: '#ffd36e' },
  { petal: '#ffc9e0', center: '#fff3b8' },
  { petal: '#dcd0ff', center: '#ffe08a' },
  { petal: '#c4e8ff', center: '#ffffff' },
  { petal: '#ffe3ee', center: '#ffadc9' },
  { petal: '#e9fbff', center: '#a8dcff' },
]
const MAX = 170

export default function FlowerCursor() {
  const ref = useRef(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const flowers = []
    let w = 0
    let h = 0
    let raf = 0
    let last = null

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const spawn = (x, y, burst = false) => {
      const pal = PALETTES[(Math.random() * PALETTES.length) | 0]
      const angle = Math.random() * Math.PI * 2
      const speed = burst ? 0.8 + Math.random() * 1.8 : 0.15 + Math.random() * 0.45
      flowers.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        r: burst ? 7 + Math.random() * 10 : 6 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.05,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.25,
        life: 1,
        age: 0,
        decay: 0.006 + Math.random() * 0.007,
        petals: Math.random() < 0.3 ? 6 : 5,
        pal,
      })
      if (flowers.length > MAX) flowers.splice(0, flowers.length - MAX)
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const drawFlower = (f) => {
      const grow = Math.min(1, f.age / 12)
      const scale = 0.35 + 0.65 * (1 - Math.pow(1 - grow, 3))
      const alpha = Math.pow(f.life, 1.4) * 0.95
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(f.rot)
      ctx.scale(scale, scale)
      ctx.globalAlpha = alpha
      ctx.shadowColor = 'rgba(120, 180, 240, 0.35)'
      ctx.shadowBlur = 6
      ctx.fillStyle = f.pal.petal
      const step = (Math.PI * 2) / f.petals
      for (let i = 0; i < f.petals; i++) {
        ctx.rotate(step)
        ctx.beginPath()
        ctx.ellipse(0, -f.r * 0.62, f.r * 0.42, f.r * 0.66, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.shadowBlur = 0
      ctx.fillStyle = f.pal.center
      ctx.beginPath()
      ctx.arc(0, 0, f.r * 0.3, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    const tick = () => {
      ctx.clearRect(0, 0, w, h)
      for (let i = flowers.length - 1; i >= 0; i--) {
        const f = flowers[i]
        f.age++
        f.x += f.vx
        f.y += f.vy
        f.vx *= 0.985
        f.vy = f.vy * 0.985 + 0.004 // flota y luego cae muy suave
        f.rot += f.vr
        f.life -= f.decay
        if (f.life <= 0) flowers.splice(i, 1)
        else drawFlower(f)
      }
      raf = flowers.length ? requestAnimationFrame(tick) : 0
    }

    const onMove = (e) => {
      const x = e.clientX
      const y = e.clientY
      if (!last) last = { x, y }
      const d = Math.hypot(x - last.x, y - last.y)
      if (d > 16) {
        spawn(x, y)
        if (Math.random() < 0.25) spawn(x, y)
        last = { x, y }
      }
    }
    const onDown = (e) => {
      for (let i = 0; i < 9; i++) spawn(e.clientX, e.clientY, true)
    }
    const onHide = () => {
      if (document.hidden) {
        flowers.length = 0
        ctx.clearRect(0, 0, w, h)
      }
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('visibilitychange', onHide)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [])

  return <canvas ref={ref} className="flower-canvas" aria-hidden="true" />
}
