import { Wind } from 'lucide-react'
import { WindMapView, WIND_TEXTS_PT } from '../components/WindMap'
import type { WindTexts } from '../components/WindMap'
import { useApp } from './i18n'
import type { Lang } from './i18n'

/** Textos do mapa de ventos nos 5 idiomas do app */
const TEXTS: Record<Lang, WindTexts & { title: string; hint: string }> = {
  'pt-BR': {
    ...WIND_TEXTS_PT,
    title: 'Mapa de ventos',
    hint: 'Toque no mapa para ver o vento em qualquer ponto. Use dois dedos para dar zoom.',
  },
  'pt-PT': {
    ...WIND_TEXTS_PT,
    title: 'Mapa de ventos',
    hint: 'Toque no mapa para ver o vento em qualquer ponto. Use dois dedos para fazer zoom.',
    loading: 'A carregar o mapa de ventos…',
    fullscreen: 'Ver em ecrã inteiro',
    exitFullscreen: 'Sair do ecrã inteiro',
    rotateHint: 'Rode o telemóvel para ver o mapa ainda maior',
    play: 'Ver o vento a mudar nas próximas horas',
    updated: 'Atualizado às {time} · atualiza sozinho a cada 30 min',
  },
  en: {
    title: 'Wind map',
    hint: 'Tap the map to see the wind at any point. Use two fingers to zoom.',
    loading: 'Loading the wind map…',
    error: 'Wind map unavailable right now.',
    knots: 'kn',
    from: 'From',
    gusts: 'gusts',
    now: 'Now',
    play: 'Watch the wind change over the next hours',
    pause: 'Pause the timeline',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomReset: 'Show the whole map',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    rotateHint: 'Turn your phone sideways to see the map even bigger',
    slider: 'Wind forecast time',
    atMarina: 'At Saco da Ribeira:',
    legend: 'Wind (km/h):',
    updated: 'Updated at {time} · refreshes every 30 min',
    disclaimer:
      'Forecast from weather models (Open-Meteo), not wind measured live. Near hills and the coast, real wind may vary. Before heading out, always check the Brazilian Navy and Port Authority warnings.',
  },
  es: {
    title: 'Mapa de vientos',
    hint: 'Toca el mapa para ver el viento en cualquier punto. Usa dos dedos para hacer zoom.',
    loading: 'Cargando el mapa de vientos…',
    error: 'Mapa de vientos no disponible en este momento.',
    knots: 'nudos',
    from: 'Del',
    gusts: 'ráfagas',
    now: 'Ahora',
    play: 'Ver el viento cambiando en las próximas horas',
    pause: 'Pausar la línea de tiempo',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    zoomReset: 'Ver el mapa completo',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    rotateHint: 'Gira el móvil para ver el mapa aún más grande',
    slider: 'Hora del pronóstico del viento',
    atMarina: 'En Saco da Ribeira:',
    legend: 'Viento (km/h):',
    updated: 'Actualizado a las {time} · se actualiza cada 30 min',
    disclaimer:
      'Pronóstico de modelos meteorológicos (Open-Meteo), no es el viento medido en tiempo real. Cerca de los cerros y de la costa, el viento real puede variar. Antes de salir, consulta siempre los avisos de la Marina de Brasil y de la Capitanía de Puertos.',
  },
  fr: {
    title: 'Carte des vents',
    hint: 'Touchez la carte pour voir le vent à n’importe quel point. Utilisez deux doigts pour zoomer.',
    loading: 'Chargement de la carte des vents…',
    error: 'Carte des vents indisponible pour le moment.',
    knots: 'nœuds',
    from: 'Du',
    gusts: 'rafales',
    now: 'Maintenant',
    play: 'Voir le vent évoluer dans les prochaines heures',
    pause: 'Mettre la chronologie en pause',
    zoomIn: 'Zoomer',
    zoomOut: 'Dézoomer',
    zoomReset: 'Voir toute la carte',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    rotateHint: 'Tournez votre téléphone pour voir la carte en plus grand',
    slider: 'Heure de la prévision du vent',
    atMarina: 'À Saco da Ribeira :',
    legend: 'Vent (km/h) :',
    updated: 'Mis à jour à {time} · actualisation toutes les 30 min',
    disclaimer:
      'Prévision issue de modèles météorologiques (Open-Meteo), pas le vent mesuré en direct. Près des collines et de la côte, le vent réel peut varier. Avant de sortir, consultez toujours les avis de la Marine brésilienne et de la Capitainerie.',
  },
}

/** Mapa de ventos dentro da aba Tempo do app */
export default function AppWind() {
  const { lang, locale, dir } = useApp()
  const text = TEXTS[lang] ?? TEXTS['pt-BR']
  return (
    <section aria-label={text.title} className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-3">
      <div className="mb-3 flex items-center gap-2 px-1">
        <Wind size={18} className="text-teal" aria-hidden="true" />
        <h2 className="font-display text-lg font-light normal-case tracking-wide text-white">{text.title}</h2>
      </div>
      <p className="mb-3 px-1 text-xs text-white/60">{text.hint}</p>
      <WindMapView texts={text} dir={dir} locale={locale} />
    </section>
  )
}
