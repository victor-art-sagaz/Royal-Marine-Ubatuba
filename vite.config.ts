import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Pede ao navegador para baixar logo no início as fontes usadas na abertura do site.
 * Assim o texto já aparece com a fonte certa e a página não "pula" quando a fonte chega.
 */
function preloadFontesDaAbertura(): Plugin {
  const fontes = ['oswald-latin-300-normal', 'oswald-latin-400-normal', 'roboto-latin-300-normal', 'roboto-latin-400-normal']
  return {
    name: 'preload-fontes-da-abertura',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const arquivos = Object.keys(ctx.bundle ?? {}).filter(
          (nome) => nome.endsWith('.woff2') && fontes.some((fonte) => nome.includes(`${fonte}-`)),
        )
        return arquivos.map((nome) => ({
          tag: 'link',
          attrs: { rel: 'preload', href: `/${nome}`, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head' as const,
        }))
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), preloadFontesDaAbertura()],
})
