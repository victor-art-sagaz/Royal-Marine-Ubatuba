import { useEffect, useState } from 'react'

/** Tema do app: escuro (padrão, o visual original) ou claro */
export type AppTheme = 'dark' | 'light'

const KEY = 'rm-app-theme'

function readTheme(): AppTheme {
  try {
    return window.localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

/** Cores do fundo da página e da barra do celular em cada tema */
export const THEME_COLORS: Record<AppTheme, string> = {
  dark: '#0a1a33',
  light: '#f3f8fb',
}

export function useAppTheme() {
  const [theme, setTheme] = useState<AppTheme>(readTheme)

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, theme)
    } catch {
      /* sem armazenamento: o tema vale só nesta visita */
    }

    // Fundo da página e cor da barra de status do celular
    const html = document.documentElement
    const previousBg = html.style.backgroundColor
    html.style.backgroundColor = THEME_COLORS[theme]
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const previousMeta = meta?.content
    if (meta) meta.content = THEME_COLORS[theme]

    return () => {
      html.style.backgroundColor = previousBg
      if (meta && previousMeta) meta.content = previousMeta
    }
  }, [theme])

  return { theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }
}

/** Nome do botão nos 5 idiomas do app */
export const THEME_LABEL: Record<string, { toLight: string; toDark: string }> = {
  'pt-BR': { toLight: 'Usar tema claro', toDark: 'Usar tema escuro' },
  'pt-PT': { toLight: 'Usar tema claro', toDark: 'Usar tema escuro' },
  en: { toLight: 'Use light theme', toDark: 'Use dark theme' },
  es: { toLight: 'Usar tema claro', toDark: 'Usar tema oscuro' },
  fr: { toLight: 'Utiliser le thème clair', toDark: 'Utiliser le thème sombre' },
}
