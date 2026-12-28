import { useEffect, useRef } from 'react'

// Fondo negro con una luz Ice Blue que sigue al mouse (o al dedo) con suavidad.
// Solo se mueve con transform, para que no pese ni en celulares.
export default function Background() {
  const glow = useRef(null)

  useEffect(() => {
    // Con las animaciones apagadas, la luz queda quieta en computadoras; en aparatos táctiles
    // sigue al dedo y también al mouse o mousepad que tengan conectado
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    // Punto de reposo: el mismo left/top que tiene .bg-glow en global.css
    const homeX = () => window.innerWidth * 0.5
    const homeY = () => window.innerHeight * 0.36
    let x = homeX()
    let y = homeY()
    let tx = x
    let ty = y
    let raf = 0
    let prev = 0

    const tick = (now) => {
      const dt = Math.min(now - prev, 50)
      prev = now
      const k = 1 - Math.exp(-dt / 170) // misma suavidad en pantallas de 60 o 120 Hz
      x += (tx - x) * k
      y += (ty - y) * k
      glow.current.style.transform = `translate3d(${x - homeX()}px, ${y - homeY()}px, 0)`
      raf = Math.hypot(tx - x, ty - y) > 0.4 ? requestAnimationFrame(tick) : 0
    }
    const goTo = (nx, ny) => {
      tx = nx
      ty = ny
      if (!raf) {
        prev = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    const onMove = (e) => {
      if (!calm.matches || navigator.maxTouchPoints > 0) goTo(e.clientX, e.clientY)
    }
    const onTouch = (e) => goTo(e.touches[0].clientX, e.touches[0].clientY)

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('touchstart', onTouch, { passive: true })
    window.addEventListener('touchmove', onTouch, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('touchstart', onTouch)
      window.removeEventListener('touchmove', onTouch)
    }
  }, [])

  return (
    <div className="bg-scene" aria-hidden="true">
      <div className="bg-glow" ref={glow}>
        <i />
      </div>
      <div className="bg-grain" />
    </div>
  )
}
