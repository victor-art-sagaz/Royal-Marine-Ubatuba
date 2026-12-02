import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { isStandalone } from './lib/standalone'
import Home from './pages/Home'

// Cada página só é baixada quando a pessoa abre ela: a página inicial carrega bem mais rápido
const AppShell = lazy(() => import('./app/AppShell'))
const AppTide = lazy(() => import('./app/AppTide'))
const AppWeather = lazy(() => import('./app/AppWeather'))
const AppFeed = lazy(() => import('./app/AppFeed'))
const About = lazy(() => import('./pages/About'))
const AboutUbatuba = lazy(() => import('./pages/AboutUbatuba'))
const Coming = lazy(() => import('./pages/Coming'))
const Contact = lazy(() => import('./pages/Contact'))
const News = lazy(() => import('./pages/News'))
const NewsPost = lazy(() => import('./pages/NewsPost'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Referral = lazy(() => import('./pages/Referral'))
const Review = lazy(() => import('./pages/Review'))
const Terms = lazy(() => import('./pages/Terms'))
const Tide = lazy(() => import('./pages/Tide'))
const BoatCare = lazy(() => import('./pages/BoatCare'))
const Weather = lazy(() => import('./pages/Weather'))

/** Aparece por um instante enquanto a página é baixada */
function Carregando({ dark = false }: { dark?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex min-h-[60vh] items-center justify-center ${dark ? 'bg-navy-dark' : ''}`}
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-teal/30 border-t-teal" aria-hidden="true" />
      <span className="sr-only">Carregando</span>
    </div>
  )
}

const page = (node: ReactNode, dark = false) => <Suspense fallback={<Carregando dark={dark} />}>{node}</Suspense>

/** No app instalado, só existem Maré e Tempo: qualquer página do site leva para a Maré */
function SiteLayout() {
  // Botão "Visitar o site" do perfil do app: abre o site completo mesmo dentro do app instalado
  try {
    if (new URLSearchParams(window.location.search).has('site')) {
      sessionStorage.setItem('rm-ver-site', '1')
    }
  } catch {
    // Se o navegador bloquear o armazenamento, o site segue o comportamento normal
  }
  let verSite = false
  try {
    verSite = sessionStorage.getItem('rm-ver-site') === '1'
  } catch {
    verSite = false
  }
  return isStandalone() && !verSite ? <Navigate to="/app/mare" replace /> : <Layout />
}

export default function App() {
  return (
    <Routes>
      {/* App instalável: interface própria, só Tábua de Maré e Previsão do Tempo */}
      <Route path="/app" element={page(<AppShell />, true)}>
        <Route index element={<Navigate to="/app/mare" replace />} />
        <Route path="mare" element={page(<AppTide />, true)} />
        <Route path="tempo" element={page(<AppWeather />, true)} />
        <Route path="mural" element={page(<AppFeed />, true)} />
        <Route path="*" element={<Navigate to="/app/mare" replace />} />
      </Route>

      {/* Site */}
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/newpage" element={page(<Weather />)} />
        <Route path="/tabua-de-mare" element={page(<Tide />)} />
        <Route path="/cuidados-a-bordo" element={page(<BoatCare />)} />
        <Route path="/about-us" element={page(<About />)} />
        <Route path="/news" element={page(<News />)} />
        <Route path="/news/:id" element={page(<NewsPost />)} />
        <Route path="/contact" element={page(<Contact />)} />
        <Route path="/newpage1" element={page(<AboutUbatuba />)} />
        <Route path="/indique" element={page(<Referral />)} />
        <Route path="/avaliar" element={page(<Review />)} />
        <Route path="/privacidade" element={page(<Privacy />)} />
        <Route path="/termos-de-uso" element={page(<Terms />)} />
        <Route path="*" element={page(<Coming title="PÁGINA NÃO ENCONTRADA" />)} />
      </Route>
    </Routes>
  )
}
