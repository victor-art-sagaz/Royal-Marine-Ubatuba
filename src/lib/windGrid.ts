import { openMeteoFetch } from './openMeteo'

/**
 * Mapa de ventos: previsão do vento numa grade de pontos sobre o mar de Ubatuba.
 * Um único pedido ao Open-Meteo traz todos os pontos (hora a hora, 3 dias).
 */

/** Área do mapa: de Tabatinga (divisa com Caraguatatuba) até a Ilha das Couves */
export const WIND_BOUNDS = { north: -23.3, south: -23.64, west: -45.36, east: -44.84 }

/** Grade de 9 × 7 = 63 pontos (um a cada ~6 km) */
export const GRID_COLS = 9
export const GRID_ROWS = 7

export interface WindGrid {
  /** Quando os dados foram buscados (para mostrar "Atualizado às…") */
  fetchedAt: number
  /** Horários locais (AAAA-MM-DDTHH:MM) */
  times: string[]
  /** Latitudes das linhas (de norte para sul) e longitudes das colunas (de oeste para leste) */
  lats: number[]
  lons: number[]
  /** Para cada hora: componentes do vento (km/h) e rajadas, em ordem [linha][coluna] achatada */
  u: Float32Array[]
  v: Float32Array[]
  gust: Float32Array[]
}

function gridAxes() {
  const { north, south, west, east } = WIND_BOUNDS
  const lats = Array.from({ length: GRID_ROWS }, (_, i) => north + ((south - north) * i) / (GRID_ROWS - 1))
  const lons = Array.from({ length: GRID_COLS }, (_, j) => west + ((east - west) * j) / (GRID_COLS - 1))
  return { lats, lons }
}

interface PointResponse {
  hourly: {
    time: string[]
    wind_speed_10m: (number | null)[]
    wind_direction_10m: (number | null)[]
    wind_gusts_10m: (number | null)[]
  }
}

export async function fetchWindGrid(signal?: AbortSignal): Promise<WindGrid> {
  const { lats, lons } = gridAxes()
  const pointLats: string[] = []
  const pointLons: string[] = []
  for (const lat of lats) {
    for (const lon of lons) {
      pointLats.push(lat.toFixed(3))
      pointLons.push(lon.toFixed(3))
    }
  }

  const params = new URLSearchParams({
    latitude: pointLats.join(','),
    longitude: pointLons.join(','),
    hourly: 'wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    wind_speed_unit: 'kmh',
    forecast_days: '3',
    timezone: 'America/Sao_Paulo',
  })
  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`
  const res = await openMeteoFetch(url, signal)
  if (!res.ok) throw new Error('Mapa de ventos indisponível')
  const json = (await res.json()) as PointResponse | PointResponse[]
  const points = Array.isArray(json) ? json : [json]
  if (points.length !== lats.length * lons.length) throw new Error('Mapa de ventos incompleto')

  const times = points[0].hourly.time
  const total = points.length
  const u: Float32Array[] = []
  const v: Float32Array[] = []
  const gust: Float32Array[] = []

  for (let h = 0; h < times.length; h++) {
    const uh = new Float32Array(total)
    const vh = new Float32Array(total)
    const gh = new Float32Array(total)
    for (let p = 0; p < total; p++) {
      const speed = points[p].hourly.wind_speed_10m[h] ?? 0
      const from = ((points[p].hourly.wind_direction_10m[h] ?? 0) * Math.PI) / 180
      // O vento "vem de" from: o movimento é para o lado oposto
      uh[p] = -speed * Math.sin(from)
      vh[p] = -speed * Math.cos(from)
      gh[p] = points[p].hourly.wind_gusts_10m[h] ?? speed
    }
    u.push(uh)
    v.push(vh)
    gust.push(gh)
  }

  return { fetchedAt: Date.now(), times, lats, lons, u, v, gust }
}

/** Vento num ponto qualquer do mapa (interpolação entre os 4 pontos da grade mais próximos) */
export function windAt(grid: WindGrid, hour: number, lat: number, lon: number) {
  const { lats, lons } = grid
  const fy = ((lat - lats[0]) / (lats[lats.length - 1] - lats[0])) * (lats.length - 1)
  const fx = ((lon - lons[0]) / (lons[lons.length - 1] - lons[0])) * (lons.length - 1)
  const y0 = Math.max(0, Math.min(lats.length - 2, Math.floor(fy)))
  const x0 = Math.max(0, Math.min(lons.length - 2, Math.floor(fx)))
  const ty = Math.max(0, Math.min(1, fy - y0))
  const tx = Math.max(0, Math.min(1, fx - x0))
  const idx = (r: number, c: number) => r * lons.length + c
  const mix = (arr: Float32Array) =>
    (arr[idx(y0, x0)] * (1 - tx) + arr[idx(y0, x0 + 1)] * tx) * (1 - ty) +
    (arr[idx(y0 + 1, x0)] * (1 - tx) + arr[idx(y0 + 1, x0 + 1)] * tx) * ty
  const u = mix(grid.u[hour])
  const v = mix(grid.v[hour])
  const gust = mix(grid.gust[hour])
  const speed = Math.hypot(u, v)
  // Direção de onde vem o vento (graus)
  const from = (Math.atan2(-u, -v) * 180) / Math.PI
  return { u, v, speed, gust, from: (from + 360) % 360 }
}

/** Cor do vento (km/h), do fraco ao forte */
export function windColor(speed: number, alpha = 1): string {
  const stops: [number, [number, number, number]][] = [
    [0, [94, 234, 212]],
    [10, [125, 211, 252]],
    [20, [190, 242, 100]],
    [30, [250, 204, 21]],
    [40, [249, 115, 22]],
    [55, [239, 68, 68]],
  ]
  let c = stops[stops.length - 1][1]
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i]
    const [b, cb] = stops[i + 1]
    if (speed <= b) {
      const t = Math.max(0, (speed - a) / (b - a))
      c = [0, 1, 2].map((k) => Math.round(ca[k] + (cb[k] - ca[k]) * t)) as [number, number, number]
      break
    }
  }
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`
}

export const WIND_LEGEND = [
  { label: '0–10', speed: 5 },
  { label: '10–20', speed: 15 },
  { label: '20–30', speed: 25 },
  { label: '30–40', speed: 35 },
  { label: '40+', speed: 50 },
]

export const toKnots = (kmh: number) => kmh / 1.852
