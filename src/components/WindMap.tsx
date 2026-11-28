import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Anchor, Pause, Play, Wind } from 'lucide-react'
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

const TILES = (() => {
  const list: { x: number; y: number; left: number; top: number }[] = []
  for (let tx = Math.floor(MIN_X / TILE); tx <= Math.floor(MAX_X / TILE); tx++) {
    for (let ty = Math.floor(MIN_Y / TILE); ty <= Math.floor(MAX_Y / TILE); ty++) {
      list.push({ x: tx, y: ty, left: ((tx * TILE - MIN_X) / MAP_W) * 100, top: ((ty * TILE - MIN_Y) / MAP_H) * 100 })
    }
  }
  return list
})()
const TILE_W = (TILE / MAP_W) * 100
const TILE_H = (TILE / MAP_H) * 100

/** Posição (em %) de um ponto no mapa */
const pos = (lat: number, lon: number) => ({
  left: `${((lonToX(lon) - MIN_X) / MAP_W) * 100}%`,
  top: `${((latToY(lat) - MIN_Y) / MAP_H) * 100}%`,
})

const PLACES = [
  { name: 'Centro', lat: -23.4336, lon: -45.0838 },
  { name: 'Ilha Anchieta', lat: -23.5445, lon: -45.0635 },
  { name: 'Ilha do Mar Virado', lat: -23.5665, lon: -45.1585 },
  { name: 'Ilha das Couves', lat: -23.4225, lon: -44.8545 },
]

/* ------------------------------------- Horários ------------------------------------- */

function hourLabel(time: string) {
  const d = new Date(`${time}:00-03:00`)
  const day = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' })
  return `${day.replace('.', '').replace(/^\w/, (c) => c.toUpperCase())} · ${time.slice(11, 16)}`
}

function currentHourIndex(times: string[]) {
  const now = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 13)
  const i = times.findIndex((t) => t.slice(0, 13) >= now)
  return i < 0 ? 0 : i
}

/* ------------------------------------- Componente ------------------------------------- */

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; grid: WindGrid }

interface Probe {
  left: string
  top: string
  speed: number
  gust: number
  from: number
}

export default function WindMap() {
  const reduceMotion = useReducedMotion()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [hour, setHour] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [probe, setProbe] = useState<Probe | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchWindGrid(controller.signal)
      .then((grid) => {
        setState({ status: 'ready', grid })
        setHour(currentHourIndex(grid.times))
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' })
      })
    return () => controller.abort()
  }, [])

  const grid = state.status === 'ready' ? state.grid : null
  const firstHour = useMemo(() => (grid ? currentHourIndex(grid.times) : 0), [grid])

  // Animação da linha do tempo (botão play)
  useEffect(() => {
    if (!playing || !grid) return
    const id = window.setInterval(() => {
      setHour((h) => (h + 1 >= grid.times.length ? firstHour : h + 1))
    }, 900)
    return () => window.clearInterval(id)
  }, [playing, grid, firstHour])

  // Partículas do vento
  useEffect(() => {
    const canvas = canvasRef.current
    const box = boxRef.current
    if (!canvas || !box || !grid) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      width = box.clientWidth
      height = box.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(box)

    const toLatLon = (px: number, py: number) => ({
      lat: yToLat(MIN_Y + (py / height) * MAP_H),
      lon: xToLon(MIN_X + (px / width) * MAP_W),
    })

    // Sem animação (preferência do sistema): setas paradas
    if (reduceMotion) {
      ctx.clearRect(0, 0, width, height)
      const step = Math.max(38, width / 14)
      for (let y = step / 2; y < height; y += step) {
        for (let x = step / 2; x < width; x += step) {
          const { lat, lon } = toLatLon(x, y)
          const w = windAt(grid, hour, lat, lon)
          const len = Math.min(step * 0.42, 6 + w.speed * 0.5)
          const ang = Math.atan2(-w.v, w.u)
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(ang)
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
      return () => observer.disconnect()
    }

    const count = Math.round(Math.min(1400, Math.max(500, (width * height) / 380)))
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      age: Math.floor(Math.random() * 80),
    }))
    const scale = width / 900 // velocidade visual proporcional ao tamanho do mapa
    let raf = 0

    const frame = () => {
      // Apaga um pouco o quadro anterior, deixando o "rastro"
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0,0,0,0.09)'
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'source-over'
      ctx.lineWidth = 1.6
      ctx.lineCap = 'round'

      for (const p of particles) {
        const { lat, lon } = toLatLon(p.x, p.y)
        const w = windAt(grid, hour, lat, lon)
        const nx = p.x + w.u * 0.09 * scale
        const ny = p.y - w.v * 0.09 * scale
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

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [grid, hour, reduceMotion])

  // Atualiza o ponto tocado quando muda o horário
  useEffect(() => {
    setProbe(null)
  }, [hour])

  function onPointer(event: ReactPointerEvent<HTMLDivElement>) {
    const box = boxRef.current
    if (!box || !grid) return
    const rect = box.getBoundingClientRect()
    const px = event.clientX - rect.left
    const py = event.clientY - rect.top
    const lat = yToLat(MIN_Y + (py / rect.height) * MAP_H)
    const lon = xToLon(MIN_X + (px / rect.width) * MAP_W)
    const w = windAt(grid, hour, lat, lon)
    setProbe({ left: `${(px / rect.width) * 100}%`, top: `${(py / rect.height) * 100}%`, speed: w.speed, gust: w.gust, from: w.from })
  }

  const marina = grid ? windAt(grid, hour, WEATHER_PLACE.lat, WEATHER_PLACE.lon) : null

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
            Veja para onde e com que força o vento sopra no mar de Ubatuba, agora e nos próximos dias. Toque no mapa para
            ver o vento em qualquer ponto.
          </p>
        </Reveal>

        <div
          ref={boxRef}
          onPointerDown={onPointer}
          className="relative w-full cursor-crosshair touch-pan-y select-none overflow-hidden rounded-3xl border border-white/10 bg-[#0b1a2e] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)]"
          style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}
        >
          {/* Mapa de fundo, escurecido no tom da Royal Marine */}
          <div className="absolute inset-0 [filter:invert(1)_hue-rotate(180deg)_brightness(0.8)_saturate(0.55)]" aria-hidden="true">
            {TILES.map((t) => (
              <img
                key={`${t.x}-${t.y}`}
                src={`https://tile.openstreetmap.org/${ZOOM}/${t.x}/${t.y}.png`}
                alt=""
                draggable={false}
                loading="lazy"
                className="absolute max-w-none"
                style={{ left: `${t.left}%`, top: `${t.top}%`, width: `${TILE_W}%`, height: `${TILE_H}%` }}
              />
            ))}
          </div>
          <div className="absolute inset-0 bg-navy-dark/25" aria-hidden="true" />

          <canvas ref={canvasRef} className="absolute inset-0" aria-hidden="true" />

          {/* Nomes dos lugares */}
          {PLACES.map((p) => (
            <span
              key={p.name}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[10px] font-medium text-white/80 [text-shadow:0_1px_3px_rgba(0,0,0,0.9)] sm:text-xs"
              style={pos(p.lat, p.lon)}
            >
              {p.name}
            </span>
          ))}

          {/* Royal Marine */}
          <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={pos(WEATHER_PLACE.lat, WEATHER_PLACE.lon)}>
            <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gold px-2 py-1 text-[10px] font-semibold text-navy-dark shadow-lg sm:text-xs">
              <Anchor size={12} aria-hidden="true" /> Royal Marine
            </span>
          </span>

          {/* Ponto tocado */}
          {probe ? (
            <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[115%]" style={{ left: probe.left, top: probe.top }}>
              <div className="whitespace-nowrap rounded-2xl border border-white/15 bg-navy-dark/90 px-3 py-2 text-xs shadow-xl backdrop-blur">
                <p className="font-medium text-white">
                  {Math.round(probe.speed)} km/h · {Math.round(toKnots(probe.speed))} nós
                </p>
                <p className="text-white/70">
                  De {directionLabel(probe.from)} · rajadas {Math.round(probe.gust)} km/h
                </p>
              </div>
            </div>
          ) : null}

          {state.status !== 'ready' ? (
            <div className="absolute inset-0 flex items-center justify-center bg-navy-dark/60 text-sm text-white/80">
              {state.status === 'loading' ? 'Carregando o mapa de ventos…' : 'Mapa de ventos indisponível no momento.'}
            </div>
          ) : null}

          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="absolute bottom-1 right-2 text-[9px] text-white/60 hover:text-white"
            onPointerDown={(e) => e.stopPropagation()}
          >
            © OpenStreetMap
          </a>
        </div>

        {grid ? (
          <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Pausar a linha do tempo' : 'Ver o vento mudando nas próximas horas'}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal text-navy-dark transition hover:bg-white"
              >
                {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
              </button>
              <div className="flex-1">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-white">{hourLabel(grid.times[hour])}</span>
                  {hour !== firstHour ? (
                    <button type="button" onClick={() => setHour(firstHour)} className="text-teal underline underline-offset-4 hover:text-white">
                      Agora
                    </button>
                  ) : (
                    <span className="text-teal">Agora</span>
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
                  aria-label="Horário da previsão do vento"
                  className="w-full accent-teal"
                />
              </div>
            </div>

            {marina ? (
              <p className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/90">
                <span className="text-gold">No Saco da Ribeira:</span> {Math.round(marina.speed)} km/h ({Math.round(toKnots(marina.speed))} nós) de{' '}
                {directionLabel(marina.from)}, rajadas {Math.round(marina.gust)} km/h
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/75">
          <span>Vento (km/h):</span>
          {WIND_LEGEND.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <span className="h-2.5 w-5 rounded-full" style={{ background: windColor(item.speed) }} aria-hidden="true" />
              {item.label}
            </span>
          ))}
        </div>

        <p className="mt-4 text-xs font-light leading-relaxed text-white/60">
          Previsão calculada (Open-Meteo), não é o vento medido na hora. Antes de sair, confira sempre os avisos da Marinha e
          da Capitania dos Portos.
        </p>
      </div>
    </section>
  )
}
