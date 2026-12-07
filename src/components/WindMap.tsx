import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Anchor, Expand, RotateCw, Maximize2, Minimize2, Minus, Pause, Play, Plus, RefreshCw, Wind } from 'lucide-react'
import Reveal from './Reveal'
import { directionLabel, WEATHER_PLACE } from '../lib/weather'
import { fetchWindGrid, toKnots, WIND_BOUNDS, WIND_LEGEND, windAt, windColor } from '../lib/windGrid'
import type { WindGrid } from '../lib/windGrid'

/* ---------------------------- Mapa de fundo (OpenStreetMap) ---------------------------- */

const ZOOM = 12
const TILE = 256
const WORLD = TILE * 2 ** ZOOM

const lonToX = (lon: number) => ((lon + 180) / 360) * WORLD
const latToY = (lat: number) => {
  const s = Math.sin((lat * Math.PI) / 180)
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * WORLD
}
const xToLon = (x: number) => (x / WORLD) * 360 - 180
const yToLat = (y: number) => {
  const n = Math.PI - (2 * Math.PI * y) / WORLD
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
}

const MIN_X = lonToX(WIND_BOUNDS.west)
const MAX_X = lonToX(WIND_BOUNDS.east)
const MIN_Y = latToY(WIND_BOUNDS.north)
const MAX_Y = latToY(WIND_BOUNDS.south)
const MAP_W = MAX_X - MIN_X
const MAP_H = MAX_Y - MIN_Y

interface MapTile {
  key: string
  url: string
  left: number
  top: number
  width: number
  height: number
}

/**
 * Pedaços do mapa (tiles) de um nível de detalhe z, só da parte visível.
 * Posição e tamanho em % do mapa inteiro.
 */
function tilesFor(z: number, fx0: number, fx1: number, fy0: number, fy1: number): MapTile[] {
  const size = TILE / 2 ** (z - ZOOM) // tamanho de um tile do nível z, medido no nível 12
  const x0 = Math.floor((MIN_X + fx0 * MAP_W) / size)
  const x1 = Math.floor((MIN_X + fx1 * MAP_W) / size)
  const y0 = Math.floor((MIN_Y + fy0 * MAP_H) / size)
  const y1 = Math.floor((MIN_Y + fy1 * MAP_H) / size)
  const list: MapTile[] = []
  for (let tx = x0; tx <= x1; tx++) {
    for (let ty = y0; ty <= y1; ty++) {
      list.push({
        key: `${z}/${tx}/${ty}`,
        url: `https://tile.openstreetmap.org/${z}/${tx}/${ty}.png`,
        left: ((tx * size - MIN_X) / MAP_W) * 100,
        top: ((ty * size - MIN_Y) / MAP_H) * 100,
        width: (size / MAP_W) * 100,
        height: (size / MAP_H) * 100,
      })
    }
  }
  return list
}

/** Camada de fundo (mapa inteiro, sempre carregada) */
const BASE_TILES = tilesFor(ZOOM, 0, 1, 0, 1)

/** Nível de detalhe mais alto usado nas imagens do mapa */
const MAX_DETAIL = 17

/** Fração (0 a 1) da posição de um ponto no mapa inteiro */
const frac = (lat: number, lon: number) => ({ fx: (lonToX(lon) - MIN_X) / MAP_W, fy: (latToY(lat) - MIN_Y) / MAP_H })
const fracToLatLon = (fx: number, fy: number) => ({ lat: yToLat(MIN_Y + fy * MAP_H), lon: xToLon(MIN_X + fx * MAP_W) })

const PLACES = [
  { name: 'Tabatinga', lat: -23.5838, lon: -45.2905 },
  { name: 'Maranduba', lat: -23.5408, lon: -45.2247 },
  { name: 'Ilha do Mar Virado', lat: -23.5665, lon: -45.1585 },
  { name: 'Ilha Anchieta', lat: -23.5445, lon: -45.0635 },
  { name: 'Centro', lat: -23.4336, lon: -45.0838 },
  { name: 'Ilha das Couves', lat: -23.4225, lon: -44.8545 },
]

/* ------------------------------------- Zoom ------------------------------------- */

const MAX_SCALE = 10
const REFRESH_MS = 30 * 60 * 1000

interface View {
  s: number
  ox: number
  oy: number
}

function clampView(view: View, w: number, h: number): View {
  const s = Math.min(MAX_SCALE, Math.max(1, view.s))
  return {
    s,
    ox: Math.min(0, Math.max(w - w * s, view.ox)),
    oy: Math.min(0, Math.max(h - h * s, view.oy)),
  }
}

function zoomAt(view: View, factor: number, cx: number, cy: number, w: number, h: number): View {
  const s = Math.min(MAX_SCALE, Math.max(1, view.s * factor))
  const k = s / view.s
  return clampView({ s, ox: cx - (cx - view.ox) * k, oy: cy - (cy - view.oy) * k }, w, h)
}

/* ------------------------------------- Horários ------------------------------------- */

function hourLabel(time: string, locale: string) {
  const d = new Date(`${time}:00-03:00`)
  const day = d.toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' })
  return `${day.replace('.', '').replace(/^\w/, (c) => c.toUpperCase())} · ${time.slice(11, 16)}`
}

function currentHourIndex(times: string[]) {
  const now = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 13)
  const i = times.findIndex((t) => t.slice(0, 13) >= now)
  return i < 0 ? 0 : i
}

const clock = (ms: number, locale: string) =>
  new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })

/* ------------------------------------- Textos ------------------------------------- */

export interface WindTexts {
  loading: string
  error: string
  knots: string
  from: string
  gusts: string
  now: string
  play: string
  pause: string
  zoomIn: string
  zoomOut: string
  zoomReset: string
  fullscreen: string
  exitFullscreen: string
  rotateHint: string
  slider: string
  atMarina: string
  legend: string
  /** "{time}" é trocado pelo horário */
  updated: string
  disclaimer: string
}

export const WIND_TEXTS_PT: WindTexts = {
  loading: 'Carregando o mapa de ventos…',
  error: 'Mapa de ventos indisponível no momento.',
  knots: 'nós',
  from: 'De',
  gusts: 'rajadas',
  now: 'Agora',
  play: 'Ver o vento mudando nas próximas horas',
  pause: 'Pausar a linha do tempo',
  zoomIn: 'Aproximar',
  zoomOut: 'Afastar',
  zoomReset: 'Ver o mapa inteiro',
  fullscreen: 'Ver em tela cheia',
  exitFullscreen: 'Sair da tela cheia',
  rotateHint: 'Vire o celular de lado para ver o mapa ainda maior',
  slider: 'Horário da previsão do vento',
  atMarina: 'No Saco da Ribeira:',
  legend: 'Vento (km/h):',
  updated: 'Atualizado às {time} · atualiza sozinho a cada 30 min',
  disclaimer:
    'Previsão calculada por modelos meteorológicos (Open-Meteo), não é o vento medido na hora. Perto de morros e da costa, o vento real pode variar. Antes de sair, confira sempre os avisos da Marinha e da Capitania dos Portos.',
}

/* ------------------------------------- Componente ------------------------------------- */

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; grid: WindGrid }

interface WindMapViewProps {
  texts?: WindTexts
  /** Nome da direção do vento (ex.: 'NE'), no idioma da tela */
  dir?: (degrees: number) => string
  locale?: string
}

/** O mapa em si (usado no site e no app) */
export function WindMapView({ texts = WIND_TEXTS_PT, dir = directionLabel, locale = 'pt-BR' }: WindMapViewProps) {
  const reduceMotion = useReducedMotion()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [hour, setHour] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [probe, setProbe] = useState<{ lat: number; lon: number } | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setView] = useState<View>({ s: 1, ox: 0, oy: 0 })
  const [refreshing, setRefreshing] = useState(false)
  const [full, setFull] = useState(false)

  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const viewRef = useRef(view)
  viewRef.current = view
  const sizeRef = useRef(size)
  sizeRef.current = size
  const hourTimeRef = useRef<string | null>(null)

  const grid = state.status === 'ready' ? state.grid : null
  if (grid) hourTimeRef.current = grid.times[hour] ?? null

  /* ---------- Dados: busca e atualização automática (a cada 30 min) ---------- */

  const load = useCallback(async (signal?: AbortSignal) => {
    setRefreshing(true)
    try {
      const fresh = await fetchWindGrid(signal)
      setState({ status: 'ready', grid: fresh })
      // Mantém o mesmo horário escolhido, se ele ainda existir na previsão nova
      const keep = hourTimeRef.current ? fresh.times.indexOf(hourTimeRef.current) : -1
      const first = currentHourIndex(fresh.times)
      setHour(keep >= first ? keep : first)
    } catch {
      if (!signal?.aborted) setState((old) => (old.status === 'ready' ? old : { status: 'error' }))
    } finally {
      if (!signal?.aborted) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    const id = window.setInterval(() => load(), REFRESH_MS)
    return () => {
      controller.abort()
      window.clearInterval(id)
    }
  }, [load])

  // Voltou para a aba depois de um tempo? Atualiza na hora.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      const fetchedAt = state.status === 'ready' ? state.grid.fetchedAt : 0
      if (Date.now() - fetchedAt > REFRESH_MS) load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load, state])

  const firstHour = useMemo(() => (grid ? currentHourIndex(grid.times) : 0), [grid])

  // Linha do tempo automática (botão play)
  useEffect(() => {
    if (!playing || !grid) return
    const id = window.setInterval(() => {
      setHour((h) => (h + 1 >= grid.times.length ? firstHour : h + 1))
    }, 900)
    return () => window.clearInterval(id)
  }, [playing, grid, firstHour])

  /* ---------- Tamanho do mapa ---------- */

  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const update = () => {
      const w = box.clientWidth
      const h = box.clientHeight
      const before = sizeRef.current.w
      // Mantém o mesmo pedaço do mapa na tela quando o tamanho muda (ex.: ao entrar na tela cheia)
      const k = before > 0 ? w / before : 1
      setSize({ w, h })
      setView((v) => clampView({ s: v.s, ox: v.ox * k, oy: v.oy * k }, w, h))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    return () => observer.disconnect()
  }, [full])

  /* ---------- Vento animado (partículas) ---------- */

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !grid || size.w === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { w: width, h: height } = size
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const toLatLon = (sx: number, sy: number) => {
      const v = viewRef.current
      return fracToLatLon((sx - v.ox) / v.s / width, (sy - v.oy) / v.s / height)
    }

    // Sem animação (preferência do sistema): setas paradas
    if (reduceMotion) {
      ctx.clearRect(0, 0, width, height)
      const step = Math.max(38, width / 14)
      for (let y = step / 2; y < height; y += step) {
        for (let x = step / 2; x < width; x += step) {
          const { lat, lon } = toLatLon(x, y)
          const w = windAt(grid, hour, lat, lon)
          const len = Math.min(step * 0.42, 6 + w.speed * 0.5)
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(Math.atan2(-w.v, w.u))
          ctx.strokeStyle = windColor(w.speed, 0.95)
          ctx.fillStyle = windColor(w.speed, 0.95)
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(-len, 0)
          ctx.lineTo(len, 0)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(len + 2, 0)
          ctx.lineTo(len - 5, -4)
          ctx.lineTo(len - 5, 4)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
      }
      return
    }

    const count = Math.round(Math.min(1500, Math.max(500, (width * height) / 360)))
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      age: Math.floor(Math.random() * 80),
    }))
    const speedScale = width / 900
    let lastView = viewRef.current
    let raf = 0

    const frame = () => {
      // Mapa mexeu (zoom/arrastar)? Limpa os rastros antigos
      if (viewRef.current !== lastView) {
        ctx.clearRect(0, 0, width, height)
        lastView = viewRef.current
      }
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0,0,0,0.09)'
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'source-over'
      ctx.lineWidth = 1.6
      ctx.lineCap = 'round'

      for (const p of particles) {
        const { lat, lon } = toLatLon(p.x, p.y)
        const w = windAt(grid, hour, lat, lon)
        const nx = p.x + w.u * 0.09 * speedScale
        const ny = p.y - w.v * 0.09 * speedScale
        ctx.strokeStyle = windColor(w.speed, 0.9)
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(nx, ny)
        ctx.stroke()
        p.x = nx
        p.y = ny
        p.age += 1
        if (p.age > 90 || p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
          p.x = Math.random() * width
          p.y = Math.random() * height
          p.age = 0
        }
      }
      raf = requestAnimationFrame(frame)
    }
    ctx.clearRect(0, 0, width, height)
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, hour, reduceMotion, size, reduceMotion ? view : null])

  /* ---------- Zoom e arrastar (dedos, mouse e botões) ---------- */

  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef({ moved: 0, pinchDist: 0, midX: 0, midY: 0 })

  const local = (event: { clientX: number; clientY: number }) => {
    const rect = boxRef.current!.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!boxRef.current) return
    boxRef.current.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, local(event))
    gesture.current.moved = 0
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      gesture.current.pinchDist = Math.hypot(a.x - b.x, a.y - b.y)
      gesture.current.midX = (a.x + b.x) / 2
      gesture.current.midY = (a.y + b.y) / 2
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(event.pointerId)
    if (!prev) return
    const now = local(event)
    pointers.current.set(event.pointerId, now)
    const { w, h } = sizeRef.current

    if (pointers.current.size === 1) {
      const dx = now.x - prev.x
      const dy = now.y - prev.y
      gesture.current.moved += Math.abs(dx) + Math.abs(dy)
      if (viewRef.current.s > 1) {
        setView((v) => clampView({ ...v, ox: v.ox + dx, oy: v.oy + dy }, w, h))
      }
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      const midX = (a.x + b.x) / 2
      const midY = (a.y + b.y) / 2
      const g = gesture.current
      g.moved += 10
      // Calcula agora (e não dentro do setView): o React pode aplicar a mudança mais tarde,
      // quando a distância guardada já foi trocada pela do próximo movimento. Era isso que invertia a pinça.
      const factor = dist / (g.pinchDist || dist)
      const panX = midX - g.midX
      const panY = midY - g.midY
      setView((v) => {
        const zoomed = zoomAt(v, factor, midX, midY, w, h)
        return clampView({ ...zoomed, ox: zoomed.ox + panX, oy: zoomed.oy + panY }, w, h)
      })
      g.pinchDist = dist
      g.midX = midX
      g.midY = midY
    }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const point = pointers.current.get(event.pointerId)
    const single = pointers.current.size === 1
    pointers.current.delete(event.pointerId)
    // Toque rápido, sem arrastar: mostra o vento naquele ponto
    if (single && point && gesture.current.moved < 8 && grid) {
      const v = viewRef.current
      const { w, h } = sizeRef.current
      setProbe(fracToLatLon((point.x - v.ox) / v.s / w, (point.y - v.oy) / v.s / h))
    }
  }

  // Rodinha do mouse (computador)
  useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const { x, y } = local(event)
      const { w, h } = sizeRef.current
      setView((v) => zoomAt(v, Math.exp(-event.deltaY * 0.0015), x, y, w, h))
    }
    box.addEventListener('wheel', onWheel, { passive: false })
    return () => box.removeEventListener('wheel', onWheel)
  }, [full])

  /* ---------- Tela cheia ---------- */

  const closeFull = useCallback(() => {
    setFull(false)
    pointers.current.clear()
    try {
      ;(window.screen.orientation as ScreenOrientation & { unlock?: () => void })?.unlock?.()
    } catch {
      // nada a desfazer
    }
    if (typeof document !== 'undefined' && document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
  }, [])

  function openFull() {
    pointers.current.clear()
    setFull(true)
    // No Android e no computador, esconde também as barras do navegador (no iPhone fica só a tela cheia do site)
    try {
      document.documentElement
        .requestFullscreen?.()
        .then(() => {
          // No Android, deita a tela sozinho para o mapa ocupar o celular inteiro
          const orientation = window.screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
          return orientation?.lock?.('landscape')
        })
        .catch(() => {})
    } catch {
      // O navegador não permite: segue só com a tela cheia do site
    }
  }

  useEffect(() => {
    if (!full) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeFull()
    }
    // Se a pessoa sair da tela cheia pelo botão "voltar" do celular, fecha também a do site
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setFull(false)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
    }
  }, [full, closeFull])

  const zoomButton = (factor: number) => setView((v) => zoomAt(v, factor, size.w / 2, size.h / 2, size.w, size.h))

  /* ---------- Posição na tela ---------- */

  const screen = (lat: number, lon: number) => {
    const { fx, fy } = frac(lat, lon)
    return { left: view.ox + view.s * fx * size.w, top: view.oy + view.s * fy * size.h }
  }

  // Imagens mais detalhadas conforme o zoom (como no Google Maps)
  const detailTiles = useMemo(() => {
    if (size.w === 0) return []
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 1
    const pxPerBase = ((size.w * view.s) / MAP_W) * dpr // pixels da tela por pixel do nível 12
    const z = Math.min(MAX_DETAIL, ZOOM + Math.max(0, Math.ceil(Math.log2(pxPerBase))))
    if (z <= ZOOM) return []
    const fx0 = Math.max(0, -view.ox / (view.s * size.w))
    const fx1 = Math.min(1, (size.w - view.ox) / (view.s * size.w))
    const fy0 = Math.max(0, -view.oy / (view.s * size.h))
    const fy1 = Math.min(1, (size.h - view.oy) / (view.s * size.h))
    const list = tilesFor(z, fx0, fx1, fy0, fy1)
    return list.length > 120 ? tilesFor(z - 1, fx0, fx1, fy0, fy1) : list
  }, [size, view])

  const marina = grid ? windAt(grid, hour, WEATHER_PLACE.lat, WEATHER_PLACE.lon) : null
  const probeWind = grid && probe ? windAt(grid, hour, probe.lat, probe.lon) : null
  const probePos = probe ? screen(probe.lat, probe.lon) : null
  const marinaPos = screen(WEATHER_PLACE.lat, WEATHER_PLACE.lon)

  // O mapa (o mesmo no modo normal e na tela cheia)
  const mapElement = (
        <div
          ref={boxRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
          className={`keep-dark relative cursor-crosshair select-none overflow-hidden border border-white/10 bg-[#0b1a2e] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)] ${
            full ? 'rounded-2xl' : 'w-full rounded-3xl'
          }`}
          style={{
            aspectRatio: `${MAP_W} / ${MAP_H}`,
            // Na tela cheia: o maior tamanho que cabe na tela, sem cortar nem esticar o mapa
            width: full ? `min(100%, calc((100dvh - 24px) * ${MAP_W} / ${MAP_H}))` : undefined,
            touchAction: full || view.s > 1 ? 'none' : 'pan-y',
          }}
        >
          {/* Mapa de fundo, escurecido no tom da Royal Marine */}
          <div
            className="absolute inset-0 origin-top-left [filter:invert(1)_hue-rotate(180deg)_brightness(0.8)_saturate(0.55)]"
            style={{ transform: `translate(${view.ox}px, ${view.oy}px) scale(${view.s})` }}
            aria-hidden="true"
          >
            {[...BASE_TILES, ...detailTiles].map((t) => (
              <img
                key={t.key}
                src={t.url}
                alt=""
                draggable={false}
                decoding="async"
                className="absolute max-w-none"
                style={{ left: `${t.left}%`, top: `${t.top}%`, width: `${t.width}%`, height: `${t.height}%` }}
              />
            ))}
          </div>
          <div className="absolute inset-0 bg-navy-dark/25" aria-hidden="true" />

          <canvas ref={canvasRef} className="pointer-events-none absolute inset-0" aria-hidden="true" />

          {/* Nomes dos lugares */}
          {size.w > 0
            ? PLACES.map((p) => {
                const at = screen(p.lat, p.lon)
                return (
                  <span
                    key={p.name}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[10px] font-medium text-white/85 [text-shadow:0_1px_3px_rgba(0,0,0,0.9)] sm:text-xs"
                    style={{ left: at.left, top: at.top }}
                  >
                    {p.name}
                  </span>
                )
              })
            : null}

          {/* Royal Marine */}
          {size.w > 0 ? (
            <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: marinaPos.left, top: marinaPos.top }}>
              <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gold px-2 py-1 text-[10px] font-semibold text-navy-dark shadow-lg sm:text-xs">
                <Anchor size={12} aria-hidden="true" /> Royal Marine
              </span>
            </span>
          ) : null}

          {/* Ponto tocado */}
          {probeWind && probePos ? (
            <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[115%]" style={{ left: probePos.left, top: probePos.top }}>
              <div className="whitespace-nowrap rounded-2xl border border-white/15 bg-navy-dark/90 px-3 py-2 text-xs shadow-xl backdrop-blur">
                <p className="font-medium text-white">
                  {Math.round(probeWind.speed)} km/h · {Math.round(toKnots(probeWind.speed))} {texts.knots}
                </p>
                <p className="text-white/70">
                  {texts.from} {dir(probeWind.from)} · {texts.gusts} {Math.round(probeWind.gust)} km/h
                </p>
              </div>
            </div>
          ) : null}

          {/* Botões de zoom */}
          <div className="absolute right-2 top-2 z-20 flex flex-col gap-1.5" onPointerDown={(e) => e.stopPropagation()}>
            {[
              { label: texts.zoomIn, icon: Plus, action: () => zoomButton(1.6), disabled: view.s >= MAX_SCALE },
              { label: texts.zoomOut, icon: Minus, action: () => zoomButton(1 / 1.6), disabled: view.s <= 1 },
              { label: texts.zoomReset, icon: Maximize2, action: () => setView({ s: 1, ox: 0, oy: 0 }), disabled: view.s <= 1 },
              full
                ? { label: texts.exitFullscreen, icon: Minimize2, action: closeFull, disabled: false }
                : { label: texts.fullscreen, icon: Expand, action: openFull, disabled: false },
            ].map((b) => {
              const Icon = b.icon
              return (
                <button
                  key={b.label}
                  type="button"
                  onClick={b.action}
                  disabled={b.disabled}
                  aria-label={b.label}
                  title={b.label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-navy-dark/80 text-white shadow-lg backdrop-blur transition hover:bg-navy disabled:opacity-40"
                >
                  <Icon size={16} aria-hidden="true" />
                </button>
              )
            })}
          </div>

          {state.status !== 'ready' ? (
            <div className="absolute inset-0 flex items-center justify-center bg-navy-dark/60 text-sm text-white/80">
              {state.status === 'loading' ? texts.loading : texts.error}
            </div>
          ) : null}

          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="absolute bottom-1 right-2 z-20 text-[9px] text-white/60 hover:text-white"
            onPointerDown={(e) => e.stopPropagation()}
          >
            © OpenStreetMap
          </a>
        </div>
  )

  const mapBox = (isFull: boolean) =>
    isFull && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={texts.fullscreen}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-[#050d1c] p-3"
            style={{ height: '100dvh' }}
          >
            {mapElement}
            <p className="pointer-events-none absolute inset-x-0 bottom-6 hidden items-center justify-center gap-2 px-6 text-center text-sm text-white/75 portrait:flex">
              <RotateCw size={16} aria-hidden="true" className="shrink-0 text-teal" />
              {texts.rotateHint}
            </p>
          </div>,
          document.body,
        )
      : mapElement

  return (
      <>
        {mapBox(full)}

        {grid ? (
          <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? texts.pause : texts.play}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal text-navy-dark transition hover:bg-white"
              >
                {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
              </button>
              <div className="flex-1">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-white">{hourLabel(grid.times[hour], locale)}</span>
                  {hour !== firstHour ? (
                    <button type="button" onClick={() => setHour(firstHour)} className="text-teal underline underline-offset-4 hover:text-white">
                      {texts.now}
                    </button>
                  ) : (
                    <span className="text-teal">{texts.now}</span>
                  )}
                </div>
                <input
                  type="range"
                  min={firstHour}
                  max={grid.times.length - 1}
                  value={hour}
                  onChange={(e) => {
                    setPlaying(false)
                    setHour(Number(e.target.value))
                  }}
                  aria-label={texts.slider}
                  className="w-full accent-teal"
                />
              </div>
            </div>

            {marina ? (
              <p className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/90">
                <span className="text-gold">{texts.atMarina}</span> {Math.round(marina.speed)} km/h ({Math.round(toKnots(marina.speed))} {texts.knots}) ·{' '}
                {dir(marina.from)} · {texts.gusts} {Math.round(marina.gust)} km/h
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/75">
          <span>{texts.legend}</span>
          {WIND_LEGEND.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <span className="h-2.5 w-5 rounded-full" style={{ background: windColor(item.speed) }} aria-hidden="true" />
              {item.label}
            </span>
          ))}
          {grid ? (
            <span className="ml-auto flex items-center gap-1.5 text-white/60">
              <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
              {texts.updated.replace('{time}', clock(grid.fetchedAt, locale))}
            </span>
          ) : null}
        </div>

        <p className="mt-4 text-xs font-light leading-relaxed text-white/60">{texts.disclaimer}</p>
      </>
  )
}

/** Seção do site (página Previsão do Tempo) */
export default function WindMap() {
  return (
    <section className="bg-navy-dark py-16 text-white" aria-labelledby="mapa-ventos-titulo">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mb-8 text-center">
          <Wind className="mx-auto mb-3 text-teal" size={30} aria-hidden="true" />
          <h2 id="mapa-ventos-titulo" className="font-display text-3xl font-light tracking-wide text-white sm:text-4xl">
            Mapa de ventos
          </h2>
          <div className="mx-auto my-5 h-0.5 w-10 bg-teal" />
          <p className="mx-auto max-w-2xl text-sm font-light leading-relaxed text-white/80">
            Veja para onde e com que força o vento sopra no mar de Ubatuba, de Tabatinga à Ilha das Couves, agora e nos
            próximos dias. Toque no mapa para ver o vento em qualquer ponto e use dois dedos (ou os botões) para dar zoom.
          </p>
        </Reveal>
        <WindMapView />
      </div>
    </section>
  )
}
