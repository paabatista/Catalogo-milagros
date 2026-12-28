import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Baby, Calculator, Camera, Check, ChevronDown, CircleCheck, CircleX, Clock,
  CornerDownRight, Dumbbell, EyeOff, FlaskConical, Flower2, FolderTree, Gem, Gift, Glasses, Handbag, Heart, House, Images,
  LayoutDashboard, LayoutGrid, Lock, Mail, MessageCircle, Package, Pencil, Phone, Plane, Plus, Search, SearchX, Send, Settings,
  Share2, Shirt, ShoppingBag, SlidersHorizontal, Star, StickyNote, Store, Tag, Trash2, TriangleAlert, User, Users, Watch, X,
} from 'lucide-react'

// Dibujos propios con el mismo trazo que el resto (cuadrícula de 24 × 24)
const CUSTOM = {
  vestido: ['M9 3v3.5L7.5 9.5l2 2.5L4 21h16l-5.5-9 2-2.5L15 6.5V3', 'M9 6.5c1.2 1.8 4.8 1.8 6 0', 'M9.5 12h5'],
  traje: ['M8.5 3 4 5v16h16V5l-4.5-2', 'M8.5 3 12 12l3.5-9', 'M12 12v9', 'M8.5 3h7', 'M15.5 14h2'],
  zapatilla: ['M3 7.5V16h18v-1.5c0-1.7-1.1-2.7-2.8-3.1L15 10.6 11 6.5C9 8.5 6 9 3 7.5z', 'M3 16v3h18v-3', 'm11 10.5 1.8-1.8', 'm13.5 12 1.5-1.4'],
  tacon: ['M4 5c.8 4.2 3.8 5.3 6.8 8 2.7 2.4 5 3.2 9.2 3.5.6 0 1 .5 1 1.1V19h-6.5c-3.5 0-5-4-8-5.3L5.8 19H4.3z'],
  sandalia: ['M12 2.5c-3.6 0-5.2 2.8-4.7 6.3.4 3 .9 5 .6 7.5-.3 3.1 1.5 5.2 4.1 5.2s4.4-2.1 4.1-5.2c-.3-2.5.2-4.5.6-7.5.5-3.5-1.1-6.3-4.7-6.3z', 'M12 6.5c-.4 3-1.8 5-4.1 6', 'M12 6.5c.4 3 1.8 5 4.1 6'],
  correa: ['M2 9h5v6H2z', 'M15 9h7v6h-7', 'M7 7h8v10H7z', 'M11 12h6', 'M19.5 12h.01'],
  gorra: ['M3 15a8 8 0 0 1 16 0', 'M3 15h16c1.8.3 3 1.4 3 3-6-1.5-13-1.5-19 0z', 'M11 7v8', 'M11 5.5V7'],
  abrigo: ['M9 3 4.5 5.5 2.5 14l3 .8V21h13v-6.2l3-.8-2-8.5L15 3', 'M9 3c.5 3.5 5.5 3.5 6 0', 'M12 5.7V21', 'M5.5 14.8V11', 'M18.5 14.8V11'],
  labial: ['M9.5 11V6.5L14.5 3v8', 'M8.5 11h7v4h-7z', 'M7.5 15h9v6h-9z'],
  bano: ['M8 3v4c0 3-1.8 4.5-1.8 7 0 2.2 3 3 4.3 7h3c1.3-4 4.3-4.8 4.3-7C17.8 11.5 16 10 16 7V3', 'M8 7c1.8 3 6.2 3 8 0'],
  perfume: ['M6 11h12v10H6z', 'M10 7h4v4h-4z', 'M9 3h6v4H9z', 'M9.5 16h5'],
}

const ICONS = {
  abajo: ArrowDown, volver: ArrowLeft, ir: ArrowRight, arriba: ArrowUp, bebe: Baby, calculadora: Calculator, camara: Camera, ok: Check,
  desplegar: ChevronDown, listo: CircleCheck, cancelar: CircleX, reloj: Clock, sub: CornerDownRight, deporte: Dumbbell, oculto: EyeOff,
  demo: FlaskConical, flor: Flower2, secciones: FolderTree, joya: Gem, regalo: Gift, lentes: Glasses, bolso: Handbag, corazon: Heart,
  casa: House, fotos: Images, resumen: LayoutDashboard, todo: LayoutGrid, candado: Lock, correo: Mail, chat: MessageCircle,
  paquete: Package, editar: Pencil, telefono: Phone, avion: Plane, mas: Plus, buscar: Search, sinresultados: SearchX, enviar: Send,
  ajustes: Settings, compartir: Share2, camiseta: Shirt, bolsa: ShoppingBag, filtros: SlidersHorizontal, estrella: Star, nota: StickyNote,
  tienda: Store, etiqueta: Tag, borrar: Trash2, alerta: TriangleAlert, persona: User, equipo: Users, pulso: Watch, cerrar: X,
}

export default function Icon({ name, size = 18, filled = false, className = '', ...rest }) {
  const props = { className: `icon ${className}`, 'aria-hidden': true, ...rest }
  if (CUSTOM[name])
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" {...props}>
        {CUSTOM[name].map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    )
  const C = ICONS[name]
  return C ? <C size={size} strokeWidth={1.5} fill={filled ? 'currentColor' : 'none'} {...props} /> : null
}
